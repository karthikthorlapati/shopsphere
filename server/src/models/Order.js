const mongoose = require("mongoose");

// 1. Schema for each product inside an order
const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true
    },

    // Product details saved at purchase time
    name: {
      type: String,
      required: true
    },

    sku: {
      type: String,
      required: true
    },

    image: {
      type: String,
      default: ""
    },

    price: {
      type: Number,
      required: true,
      min: 0
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger
    },

    itemSubtotal: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { _id: false }
);


// 2. Schema for delivery address
const shippingAddressSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true
    },

    phone: {
      type: String,
      required: true,
      trim: true
    },

    addressLine: {
      type: String,
      required: true,
      trim: true
    },

    city: {
      type: String,
      required: true,
      trim: true
    },

    state: {
      type: String,
      required: true,
      trim: true
    },

    postalCode: {
      type: String,
      required: true,
      trim: true
    },

    country: {
      type: String,
      required: true,
      default: "India"
    }
  },
  { _id: false }
);


// 3. Main Order schema
const orderSchema = new mongoose.Schema(
  {
    // Customer who placed the order
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    // Products purchased
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: items => items.length > 0,
        message: "An order must contain at least one product"
      }
    },

    // Delivery information
    shippingAddress: {
      type: shippingAddressSchema,
      required: true
    },

    // Price calculations
    subtotal: {
      type: Number,
      required: true,
      min: 0
    },

    shippingFee: {
      type: Number,
      default: 0,
      min: 0
    },

    discount: {
      type: Number,
      default: 0,
      min: 0
    },

    couponCode: {
      type: String,
      trim: true,
      uppercase: true
    },

    total: {
      type: Number,
      required: true,
      min: 0
    },

    checkoutIdempotencyKey: {
      type: String,
      trim: true,
      maxlength: 100
    },

    // Payment information
    paymentMethod: {
      type: String,
      enum: ["cod", "mock"],
      required: true
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending"
    },

    // Order lifecycle
    orderStatus: {
      type: String,
      enum: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled"
      ],
      default: "pending"
    }
  },
  { timestamps: true }
);


// 4. Index for faster customer order history
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1, orderStatus: 1, createdAt: -1 });
orderSchema.index(
  { user: 1, checkoutIdempotencyKey: 1 },
  { unique: true, sparse: true }
);

module.exports = mongoose.model("Order", orderSchema);