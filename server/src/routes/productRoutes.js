
const express = require("express");
const router = express.Router();

const {
  createProduct,
  getAllProducts,
  getAdminProducts,
  getProductById,
  getProductCategories,
  updateProduct,
  deleteProduct

} = require("../controllers/productController");

const {
  protect,
  authorizeRoles
} = require("../middleware/authMiddleware");

// Public: Get all active products
router.get("/", getAllProducts);
router.get("/categories", getProductCategories);
router.get(
  "/admin/all",
  protect,
  authorizeRoles("admin"),
  getAdminProducts
);
// Public: Get a single product
router.get("/:id", getProductById);
// Admin only: Create a product
router.post(
  "/",
  protect,
  authorizeRoles("admin"),
  createProduct
);
// Admin only: Update a product
router.patch("/:id", protect, authorizeRoles("admin"), updateProduct);

// Admin only: Soft delete a product
router.delete(
  "/:id",
  protect,
  authorizeRoles("admin"),
  deleteProduct
);
module.exports = router;
