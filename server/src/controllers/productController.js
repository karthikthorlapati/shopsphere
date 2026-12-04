
const Product = require("../models/Product");
const mongoose = require("mongoose");

const createProduct = async (req, res) => {
  try {
    const {
      name,
      description,
      sku,
      price,
      category,
      brand,
      images,
      stock
    } = req.body;

    // 1. Check required fields
    if (
      !name ||
      !description ||
      !sku ||
      price === undefined ||
      !category
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required product fields"
      });
    }

    // 2. Validate price
    if (!Number.isFinite(price) || price < 0) {
      return res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number"
      });
    }

    // 3. Validate stock
    const productStock = stock === undefined ? 0 : stock;

    if (
      !Number.isInteger(productStock) ||
      productStock < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Stock must be a non-negative whole number"
      });
    }

    // 4. Check whether SKU already exists
    const existingProduct = await Product.findOne({
      sku: sku.trim().toUpperCase()
    });

    if (existingProduct) {
      return res.status(409).json({
        success: false,
        message: "Product with this SKU already exists"
      });
    }

    // 5. Create product
    const product = await Product.create({
      name,
      description,
      sku,
      price,
      category,
      brand,
      images,
      stock: productStock,
      createdBy: req.user._id
    });

    // 6. Send response
    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      product
    });

  } catch (error) {
    console.error("Create product error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A product with this SKU already exists"
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

const getAllProducts = async (req, res) => {
  try {
    // 1. Read query parameters
    const {
      search,
      category,
      minPrice,
      maxPrice,
      sort = "newest",
      page = 1,
      limit = 10
    } = req.query;

    // 2. Validate pagination
    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      !Number.isInteger(limitNumber) ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid page or limit"
      });
    }

    // 3. Build the MongoDB filter
    const filter = {
      isActive: true
    };

    if (search && search.trim()) {
      const escapedSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { description: { $regex: escapedSearch, $options: "i" } },
        { brand: { $regex: escapedSearch, $options: "i" } }
      ];
    }

    if (category && category.trim()) {
      filter.category = category.trim();
    }

    // 4. Apply price filters
    if (minPrice !== undefined || maxPrice !== undefined) {
      const min = minPrice === undefined ? 0 : Number(minPrice);
      const max = maxPrice === undefined ? Infinity : Number(maxPrice);

      if (
        !Number.isFinite(min) ||
        min < 0 ||
        (maxPrice !== undefined && (!Number.isFinite(max) || max < 0)) ||
        min > max
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid price range"
        });
      }

      filter.price = {};

      if (minPrice !== undefined) {
        filter.price.$gte = min;
      }

      if (maxPrice !== undefined) {
        filter.price.$lte = max;
      }
    }

    // 5. Decide sorting
    const sortOptions = {
      newest: { createdAt: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      name_asc: { name: 1 },
      name_desc: { name: -1 }
    };

    if (!sortOptions[sort]) {
      return res.status(400).json({
        success: false,
        message: "Invalid sort option"
      });
    }

    // 6. Calculate pagination
    const skip = (pageNumber - 1) * limitNumber;

    // 7. Fetch products and total count
    const [products, totalProducts] = await Promise.all([
      Product.find(filter)
        .sort(sortOptions[sort])
        .skip(skip)
        .limit(limitNumber)
        .lean(),

      Product.countDocuments(filter)
    ]);

    // 8. Calculate total pages
    const totalPages = Math.ceil(totalProducts / limitNumber);

    return res.status(200).json({
      success: true,
      count: products.length,
      pagination: {
        totalProducts,
        totalPages,
        currentPage: pageNumber,
        limit: limitNumber
      },
      products
    });

  } catch (error) {
    console.error("Get products error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};



const getProductById = async (req, res) => {
  try {
    // 1. Get product ID from URL
    const { id } = req.params;

    // 2. Validate MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    // 3. Find an active product
    const product = await Product.findOne({
      _id: id,
      isActive: true
    });

    // 4. Check whether product exists
    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    // 5. Return product details
    return res.status(200).json({
      success: true,
      product
    });

  } catch (error) {
    console.error("Get product error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

const getAdminProducts = async (req, res) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
    const status = req.query.status;
    const filter = {};

    if (status === "active") filter.isActive = true;
    if (status === "inactive") filter.isActive = false;
    if (status && !["active", "inactive", "all"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be active, inactive, or all"
      });
    }

    const [products, totalProducts] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      products,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalProducts / limit),
        totalProducts,
        limit
      }
    });
  } catch (error) {
    console.error("Get admin products error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch products"
    });
  }
};

const getProductCategories = async (req, res) => {
  try {
    const categories = await Product.distinct("category", { isActive: true });

    return res.status(200).json({
      success: true,
      categories: categories.sort((left, right) => left.localeCompare(right))
    });
  } catch (error) {
    console.error("Get product categories error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load product categories"
    });
  }
};

const updateProduct = async (req, res) => {
  try {
    // 1. Get product ID from URL
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    // 2. Check whether request body is empty
    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body) ||
      Object.keys(req.body).length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update"
      });
    }

    // 3. Define fields that admins are allowed to update
    const allowedFields = [
      "name",
      "description",
      "sku",
      "price",
      "category",
      "brand",
      "images",
      "stock",
      "isActive"
    ];

    const updateData = {};

    // 4. Reject unsupported fields
    for (const field of Object.keys(req.body)) {
      if (!allowedFields.includes(field)) {
        return res.status(400).json({
          success: false,
          message: `Field '${field}' cannot be updated`
        });
      }

      updateData[field] = req.body[field];
    }

    // 5. Validate price if provided
    if (
      updateData.price !== undefined &&
      (
        typeof updateData.price !== "number" ||
        !Number.isFinite(updateData.price) ||
        updateData.price < 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Price must be a valid non-negative number"
      });
    }

    // 6. Validate stock if provided
    if (
      updateData.stock !== undefined &&
      (
        typeof updateData.stock !== "number" ||
        !Number.isInteger(updateData.stock) ||
        updateData.stock < 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Stock must be a non-negative whole number"
      });
    }

    // 7. Validate isActive if provided
    if (
      updateData.isActive !== undefined &&
      typeof updateData.isActive !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false"
      });
    }

    // 8. Update the product
    const updatedProduct = await Product.findByIdAndUpdate(
      id,
      { $set: updateData },
      {
        returnDocument: "after",
        runValidators: true
      }
    );

    // 9. Check whether product exists
    if (!updatedProduct) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    // 10. Return updated product
    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product: updatedProduct
    });

  } catch (error) {
    console.error("Update product error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A product with this SKU already exists"
      });
    }

    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID"
      });
    }

    const product = await Product.findOneAndUpdate(
      { _id: id, isActive: true },
      { $set: { isActive: false } },
      { returnDocument: "after", runValidators: true }
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deactivated successfully",
      product
    });
  } catch (error) {
    console.error("Deactivate product error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

module.exports = {
  getAllProducts,
  getAdminProducts,
  getProductById,
  getProductCategories,
  createProduct,
  updateProduct,
  deleteProduct,
};