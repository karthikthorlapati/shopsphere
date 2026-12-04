const mongoose = require("mongoose");

const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Order = require("../models/Order");
const {
  canTransitionOrderStatus
} = require("../utils/orderStatus");
const { calculateCouponDiscount } = require("../utils/coupon");
const createOrder = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { shippingAddress, paymentMethod, couponCode, idempotencyKey } = req.body || {};
    let checkoutIdempotencyKey;
    if (idempotencyKey !== undefined) {
      if (typeof idempotencyKey !== "string" ||
          !idempotencyKey.trim() ||
          idempotencyKey.trim().length > 100) {
        return res.status(400).json({
          success: false,
          message: "Idempotency key must be between 1 and 100 characters"
        });
      }
      checkoutIdempotencyKey = idempotencyKey.trim();

      const existingOrder = await Order.findOne({
        user: req.user._id,
        checkoutIdempotencyKey
      }).lean();
      if (existingOrder) {
        return res.status(200).json({
          success: true,
          message: "Existing order returned",
          order: existingOrder
        });
      }
    }

    // 1. Validate shipping address
    const requiredFields = [
      "fullName",
      "phone",
      "addressLine",
      "city",
      "state",
      "postalCode"
    ];

    if (
      !shippingAddress ||
      requiredFields.some(
        field =>
          typeof shippingAddress[field] !== "string" ||
          !shippingAddress[field].trim()
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required shipping address fields"
      });
    }

    // 2. Validate payment method
    if (!["cod", "mock"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method. Use cod or mock"
      });
    }

    let createdOrder;

    // 3. Start MongoDB transaction
    await session.withTransaction(async () => {

      // Find the logged-in customer's cart
      const cart = await Cart.findOne({
        user: req.user._id
      }).session(session);

      if (!cart || cart.items.length === 0) {
        const error = new Error("Your cart is empty");
        error.statusCode = 400;
        throw error;
      }

      // Fetch current product details from MongoDB
      const productIds = cart.items.map(item => item.product);

      const products = await Product.find({
        _id: { $in: productIds },
        isActive: true
      }).session(session);

      const productMap = new Map(
        products.map(product => [
          product._id.toString(),
          product
        ])
      );

      // Prepare order items using current database prices
      const orderItems = cart.items.map(item => {
        const product = productMap.get(item.product.toString());

        if (!product) {
          const error = new Error(
            "One or more products in your cart are unavailable"
          );
          error.statusCode = 400;
          throw error;
        }

        if (item.quantity > product.stock) {
          const error = new Error(
            `Insufficient stock for ${product.name}. Available: ${product.stock}`
          );
          error.statusCode = 409;
          throw error;
        }

        return {
          product: product._id,
          name: product.name,
          sku: product.sku,
          image: product.images[0] || "",
          price: product.price,
          quantity: item.quantity,
          itemSubtotal: product.price * item.quantity
        };
      });

      // 4. Calculate order amount on the backend
      const subtotal = orderItems.reduce(
        (total, item) => total + item.itemSubtotal,
        0
      );

      const shippingFee = 0;
      let coupon;
      try {
        coupon = calculateCouponDiscount(subtotal, couponCode);
      } catch (error) {
        error.statusCode = 400;
        throw error;
      }

      const discount = coupon.discount;
      const total = subtotal + shippingFee - discount;

      // 5. Reduce stock safely
      for (const item of orderItems) {
        const stockUpdate = await Product.updateOne(
          {
            _id: item.product,
            isActive: true,
            stock: { $gte: item.quantity }
          },
          {
            $inc: { stock: -item.quantity }
          },
          { session }
        );

        if (stockUpdate.modifiedCount !== 1) {
          const error = new Error(
            `Stock is no longer available for ${item.name}. Please try again.`
          );
          error.statusCode = 409;
          throw error;
        }
      }

      // 6. Create order
      const orders = await Order.create(
        [
          {
            user: req.user._id,
            items: orderItems,
            shippingAddress: {
              fullName: shippingAddress.fullName.trim(),
              phone: shippingAddress.phone.trim(),
              addressLine: shippingAddress.addressLine.trim(),
              city: shippingAddress.city.trim(),
              state: shippingAddress.state.trim(),
              postalCode: shippingAddress.postalCode.trim(),
              country: shippingAddress.country?.trim() || "India"
            },
            subtotal,
            shippingFee,
            discount,
            couponCode: coupon.code || undefined,
            total,
            paymentMethod,
            ...(checkoutIdempotencyKey
              ? { checkoutIdempotencyKey }
              : {}),
            paymentStatus:
              paymentMethod === "mock" ? "paid" : "pending",
            orderStatus: "pending"
          }
        ],
        { session }
      );

      createdOrder = orders[0];

      // 7. Clear cart after successful order creation
      cart.items = [];
      await cart.save({ session });
    });

    // Transaction has successfully committed
    return res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order: createdOrder
    });

  } catch (error) {
    console.error("Create order error:", error);

    if (error.code === 11000 && typeof req.body?.idempotencyKey === "string") {
      const existingOrder = await Order.findOne({
        user: req.user._id,
        checkoutIdempotencyKey: req.body.idempotencyKey.trim()
      }).lean();
      if (existingOrder) {
        return res.status(200).json({
          success: true,
          message: "Existing order returned",
          order: existingOrder
        });
      }
    }

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Unable to place order. Please try again."
    });

  } finally {
    await session.endSession();
  }
};

const getMyOrders = async (req, res) => {
  try {
    // 1. Read pagination values from query parameters
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
    );

    // 2. Calculate how many documents to skip
    const skip = (page - 1) * limit;

    // 3. Fetch this customer's orders and total order count
    const [orders, totalOrders] = await Promise.all([
      Order.find({ user: req.user._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Order.countDocuments({ user: req.user._id })
    ]);

    // 4. Send the response
    return res.status(200).json({
      success: true,
      message: "Orders fetched successfully",
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalOrders / limit),
        totalOrders,
        limit
      },
      orders
    });
  } catch (error) {
    console.error("Get my orders error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders"
    });
  }
};

const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    // 1. Validate the MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID"
      });
    }

    // 2. Find the order owned by the logged-in customer
    const order = await Order.findOne({
      _id: id,
      user: req.user._id
    }).lean();

    // 3. Handle missing order or order belonging to someone else
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    // 4. Return the order
    return res.status(200).json({
      success: true,
      message: "Order fetched successfully",
      order
    });
  } catch (error) {
    console.error("Get order by ID error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch order"
    });
  }
};
const getAllOrders = async (req, res) => {
  try {
    const page = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(req.query.limit, 10) || 10)
    );

    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};

    if (req.query.status) {
      const allowedStatuses = [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled"
      ];

      if (!allowedStatuses.includes(req.query.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status"
        });
      }

      filter.orderStatus = req.query.status;
    }

    // Fetch orders and total count
    const [orders, totalOrders] = await Promise.all([
      Order.find(filter)
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Order.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      message: "All orders fetched successfully",
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalOrders / limit),
        totalOrders,
        limit
      },
      orders
    });
  } catch (error) {
    console.error("Get all orders error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch orders"
    });
  }
};

const updateOrderStatus = async (req, res) => {
  const { id } = req.params;
  const { orderStatus } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid order ID"
    });
  }

  const allowedStatuses = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled"
  ];

  if (!allowedStatuses.includes(orderStatus)) {
    return res.status(400).json({
      success: false,
      message: "Invalid order status"
    });
  }

  const session = await mongoose.startSession();
  try {
    let updatedOrder;

    await session.withTransaction(async () => {
      const existingOrder = await Order.findById(id).session(session);

      if (!existingOrder) {
        const error = new Error("Order not found");
        error.statusCode = 404;
        throw error;
      }

      if (!canTransitionOrderStatus(existingOrder.orderStatus, orderStatus)) {
        const error = new Error(
          `Cannot change order status from ${existingOrder.orderStatus} to ${orderStatus}`
        );
        error.statusCode = 400;
        throw error;
      }

      updatedOrder = await Order.findOneAndUpdate(
        {
          _id: id,
          orderStatus: existingOrder.orderStatus
        },
        {
          $set: {
            orderStatus,
            ...(orderStatus === "cancelled" && existingOrder.paymentStatus === "paid"
              ? { paymentStatus: "refunded" }
              : orderStatus === "delivered" &&
                existingOrder.paymentMethod === "cod" &&
                existingOrder.paymentStatus === "pending"
              ? { paymentStatus: "paid" }
              : {})
          }
        },
        {
          returnDocument: "after",
          runValidators: true,
          session
        }
      );

      if (!updatedOrder) {
        const error = new Error(
          "Order status changed concurrently. Please refresh and try again."
        );
        error.statusCode = 409;
        throw error;
      }

      if (orderStatus === "cancelled") {
        for (const item of existingOrder.items) {
          const stockUpdate = await Product.updateOne(
            { _id: item.product },
            { $inc: { stock: item.quantity } },
            { session }
          );

          if (stockUpdate.matchedCount !== 1) {
            const error = new Error(
              `Product ${item.name} was not found. Stock restoration failed.`
            );
            error.statusCode = 409;
            throw error;
          }
        }
      }
    });

    return res.status(200).json({
      success: true,
      message: orderStatus === "cancelled"
        ? "Order cancelled and inventory restored successfully"
        : "Order status updated successfully",
      order: updatedOrder
    });
  } catch (error) {
    console.error("Update order status error:", error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Failed to update order status"
    });
  } finally {
    await session.endSession();
  }
};
const completeAdminPayment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID"
      });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }
    if (order.orderStatus === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cancelled orders cannot be marked as paid"
      });
    }
    if (order.paymentStatus === "refunded") {
      return res.status(400).json({
        success: false,
        message: "Refunded orders cannot be marked as paid"
      });
    }
    if (order.paymentStatus === "paid") {
      return res.status(200).json({
        success: true,
        message: "Payment already recorded",
        order
      });
    }

    order.paymentStatus = "paid";
    await order.save();

    return res.status(200).json({
      success: true,
      message: "Payment recorded successfully",
      order
    });
  } catch (error) {
    console.error("Complete payment error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to update payment status"
    });
  }
};

const cancelMyOrder = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { id } = req.params;

    // 1. Validate the order ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID"
      });
    }

    let cancelledOrder;

    // 2. Start a MongoDB transaction
    await session.withTransaction(async () => {

      // Find an order belonging to the logged-in customer
      const order = await Order.findOne({
        _id: id,
        user: req.user._id
      }).session(session);

      if (!order) {
        const error = new Error("Order not found");
        error.statusCode = 404;
        throw error;
      }

      // 3. Check whether cancellation is allowed
      if (
        !canTransitionOrderStatus(
          order.orderStatus,
          "cancelled"
        )
      ) {
        const error = new Error(
          `Cannot cancel an order with status ${order.orderStatus}`
        );
        error.statusCode = 400;
        throw error;
      }

      // 4. Change the status conditionally
      const updatedOrder = await Order.findOneAndUpdate(
        {
          _id: order._id,
          user: req.user._id,
          orderStatus: order.orderStatus
        },
        {
          $set: {
            orderStatus: "cancelled",
            ...(order.paymentStatus === "paid" ? { paymentStatus: "refunded" } : {})
          }
        },
        {
          returnDocument: "after",
          runValidators: true,
          session
        }
      );

      if (!updatedOrder) {
        const error = new Error(
          "Order was modified. Please refresh and try again."
        );
        error.statusCode = 409;
        throw error;
      }

      // 5. Restore stock for every item
      for (const item of order.items) {
        const stockUpdate = await Product.updateOne(
          { _id: item.product },
          {
            $inc: { stock: item.quantity }
          },
          { session }
        );

        if (stockUpdate.matchedCount !== 1) {
          const error = new Error(
            `Product ${item.name} was not found. Stock restoration failed.`
          );
          error.statusCode = 409;
          throw error;
        }
      }

      cancelledOrder = updatedOrder;
    });

    return res.status(200).json({
      success: true,
      message: "Order cancelled and inventory restored successfully",
      order: cancelledOrder
    });

  } catch (error) {
    console.error("Cancel order error:", error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Failed to cancel order"
    });

  } finally {
    await session.endSession();
  }
};
module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  completeAdminPayment,
  cancelMyOrder
};