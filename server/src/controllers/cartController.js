const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");

const calculateCartTotals = (cart) => {
  const plainCart = typeof cart.toObject === "function" ? cart.toObject() : cart;
  const items = (plainCart.items || [])
    .filter((item) => item.product)
    .map((item) => ({
      ...item,
      itemSubtotal:
        Number(item.product?.price || 0) *
        Number(item.quantity || 0)
    }));

  const subtotal = items.reduce(
    (total, item) => total + item.itemSubtotal,
    0
  );

  return {
    ...plainCart,
    items,
    subtotal
  };
};
const addToCart = async (req, res) => {
  try {
    // 1. Read product ID and quantity from request body
    const { productId, quantity = 1 } = req.body || {};

    // 2. Validate product ID
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    // 3. Validate quantity
    if (
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive whole number"
      });
    }

    // 4. Find an active product
    const product = await Product.findOne({
      _id: productId,
      isActive: true
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found or unavailable"
      });
    }

    // 5. Find the logged-in user's cart
    let cart = await Cart.findOne({
      user: req.user._id
    });

    // 6. Calculate the final quantity
    const existingItem = cart
      ? cart.items.find(
          item => item.product.toString() === productId
        )
      : null;

    const finalQuantity = existingItem
      ? existingItem.quantity + quantity
      : quantity;

    // 7. Check available stock
    if (finalQuantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} units are available`
      });
    }

    // 8. Create a cart if the user doesn't have one
    if (!cart) {
      cart = new Cart({
        user: req.user._id,
        items: []
      });
    }

    // 9. Update an existing item or add a new item
    if (existingItem) {
      existingItem.quantity = finalQuantity;
    } else {
      cart.items.push({
        product: product._id,
        quantity
      });
    }

    // 10. Save cart
    await cart.save();

    // 11. Populate product information
    await cart.populate(
      "items.product",
      "name price images stock isActive"
    );

    // 12. Return response
    return res.status(200).json({
      success: true,
      message: "Product added to cart successfully",
      cart: calculateCartTotals(cart)
    });

  } catch (error) {
    console.error("Add to cart error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Cart creation conflict. Please try again."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

const getMyCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({
      user: req.user._id
    }).populate(
      "items.product",
      "name price images stock isActive"
    );

    if (!cart) {
      return res.status(200).json({
        success: true,
        message: "Your cart is empty",
        cart: {
          items: [],
          subtotal: 0
        }
      });
    }

    // Calculate item subtotals and cart subtotal
    const cartWithTotals = calculateCartTotals(cart);

    return res.status(200).json({
      success: true,
      message: "Cart fetched successfully",
      cart: cartWithTotals
    });

  } catch (error) {
    console.error("Get cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};
const updateCartItem = async (req, res) => {
  try {
    const { productId } = req.params;
    const { quantity } = req.body || {};

    // 1. Validate product ID
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    // 2. Validate quantity
    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: "Quantity must be a positive whole number"
      });
    }

    // 3. Find the logged-in user's cart
    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found"
      });
    }

    // 4. Find the product inside the cart
    const cartItem = cart.items.find(
      item => item.product.toString() === productId
    );

    if (!cartItem) {
      return res.status(404).json({
        success: false,
        message: "Product not found in cart"
      });
    }

    // 5. Check product availability
    const product = await Product.findOne({
      _id: productId,
      isActive: true
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product is unavailable"
      });
    }

    // 6. Check stock
    if (quantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} units are available`
      });
    }

    // 7. Update quantity
    cartItem.quantity = quantity;

    await cart.save();

    // 8. Populate product details
    await cart.populate(
      "items.product",
      "name price images stock isActive"
    );

    return res.status(200).json({
      success: true,
      message: "Cart quantity updated successfully",
      cart: calculateCartTotals(cart)
    });

  } catch (error) {
    console.error("Update cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};
const removeFromCart = async (req, res) => {
  try {
    const { productId } = req.params;

    // 1. Validate product ID
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    // 2. Find the logged-in user's cart
    const cart = await Cart.findOne({
      user: req.user._id
    });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found"
      });
    }

    // 3. Check whether the product exists in the cart
    const itemExists = cart.items.some(
      item => item.product.toString() === productId
    );

    if (!itemExists) {
      return res.status(404).json({
        success: false,
        message: "Product not found in cart"
      });
    }

    // 4. Remove the selected product
    cart.items = cart.items.filter(
      item => item.product.toString() !== productId
    );

    // 5. Save updated cart
    await cart.save();

    // 6. Populate remaining product details
    await cart.populate(
      "items.product",
      "name price images stock isActive"
    );

    return res.status(200).json({
      success: true,
      message: "Product removed from cart successfully",
      cart: calculateCartTotals(cart)
    });

  } catch (error) {
    console.error("Remove from cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};
const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({
      user: req.user._id
    });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "Cart not found"
      });
    }

    // Remove all items from the cart
    cart.items = [];

    await cart.save();

    return res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      cart: calculateCartTotals(cart)
    });

  } catch (error) {
    console.error("Clear cart error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};
module.exports = {
  addToCart,
  getMyCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  calculateCartTotals
};