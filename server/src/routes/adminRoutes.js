const express = require("express");
const router = express.Router();

const {
  protect,
  authorizeRoles,

} = require("../middleware/authMiddleware");

const {
  getDashboardStats,
  getCustomers,
  getCustomerDetails
} = require("../controllers/adminController");

router.use(protect, authorizeRoles("admin"));

router.get("/dashboard", getDashboardStats);
router.get("/customers", getCustomers);
router.get("/customers/:id", getCustomerDetails);

module.exports = router;