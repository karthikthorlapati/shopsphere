const mongoose = require("mongoose");
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");

const getDashboardStats = async (req, res) => {
  try {
    const [
      totalCustomers,
      totalProducts,
      totalOrders,
      pendingOrders,
      revenueResult,
      recentOrders
    ] = await Promise.all([
      User.countDocuments({
        role: "customer",
        isActive: true
      }),

      Product.countDocuments({
        isActive: true
      }),

      Order.countDocuments(),

      Order.countDocuments({
        orderStatus: "pending"
      }),

      Order.aggregate([
        {
          $match: {
            orderStatus: { $nin: ["cancelled"] },
            paymentStatus: { $ne: "refunded" },
            $or: [
              { paymentStatus: "paid" },
              {
                paymentMethod: "cod",
                paymentStatus: "pending",
                orderStatus: "delivered"
              }
            ]
          }
        },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$total" }
          }
        }
      ]),

      Order.find()
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean()
    ]);

    const totalRevenue = revenueResult[0]?.totalRevenue || 0;

    return res.status(200).json({
      success: true,
      message: "Dashboard statistics fetched successfully",
      stats: {
        totalCustomers,
        totalProducts,
        totalOrders,
        pendingOrders,
        totalRevenue
      },
      recentOrders
    });
  } catch (error) {
    console.error("Dashboard error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard statistics"
    });
  }
};
const getCustomers = async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Number(req.query.limit) || 10, 50);
    const search = req.query.search?.trim();

    const filter = { role: "customer" };

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } }
      ];
    }

    const [customers, total] = await Promise.all([
      User.find(filter)
        .select("name email isActive createdAt")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      User.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      customers,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Get customers error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch customers"
    });
  }
};

const getCustomerDetails = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID"
      });
    }
    const customer = await User.findOne({
      _id: req.params.id,
      role: "customer"
    })
      .select("name email isActive createdAt")
      .lean();

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: "Customer not found"
      });
    }

    const orders = await Order.find({ user: customer._id })
      .sort({ createdAt: -1 })
      .select("items subtotal discount shippingFee total paymentMethod paymentStatus orderStatus createdAt")
      .lean();

    return res.status(200).json({
      success: true,
      customer,
      orders
    });
  } catch (error) {
    console.error("Customer details error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch customer details"
    });
  }
};

module.exports = { getDashboardStats,getCustomers,getCustomerDetails };