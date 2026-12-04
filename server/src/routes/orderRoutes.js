const express = require("express");
const router = express.Router();

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");
const {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  completeAdminPayment,
  cancelMyOrder
} = require("../controllers/orderController");

// Checkout
router.post("/checkout", protect, createOrder);

// Get logged-in customer's orders
router.get("/my-orders", protect, getMyOrders);
router.patch("/:id/cancel", protect, cancelMyOrder);

router.get(
  "/admin/all",
  protect,
  authorizeRoles("admin"),
  getAllOrders
);

router.patch(
  "/admin/:id/status",
  protect,
  authorizeRoles("admin"),
  updateOrderStatus
);
router.patch(
  "/admin/:id/payment",
  protect,
  authorizeRoles("admin"),
  completeAdminPayment
);
// Get one order by ID
router.get("/:id", protect, getOrderById);
module.exports = router;