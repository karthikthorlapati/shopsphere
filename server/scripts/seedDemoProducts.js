require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("../src/models/Product");
const User = require("../src/models/User");

const imageUrl = (photoId) =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=1200&q=85`;

const demoProducts = [
  {
    name: "Mechanical Keyboard",
    description: "A tactile mechanical keyboard with a clean, compact layout for focused work and play.",
    sku: "KB-1001",
    price: 1999,
    category: "Electronics",
    brand: "KeyPro",
    images: [imageUrl("photo-1587829741301-dc798b83add3")],
    stock: 30
  },
  {
    name: "Wireless Headphones",
    description: "Comfortable over-ear headphones with rich sound and all-day wireless listening.",
    sku: "WH-1001",
    price: 2199,
    category: "Electronics",
    brand: "SoundPro",
    images: [imageUrl("photo-1505740420928-5e560c06d30e")],
    stock: 20
  },
  {
    name: "Everyday Smartwatch",
    description: "A minimal everyday watch with a bright display, activity tracking, and a soft-touch band.",
    sku: "SW-2001",
    price: 4299,
    category: "Electronics",
    brand: "Tempo",
    images: [imageUrl("photo-1523275335684-37898b6baf30")],
    stock: 14
  },
  {
    name: "Pocket Mirrorless Camera",
    description: "A lightweight camera for crisp travel photos, creative projects, and everyday memories.",
    sku: "CM-3001",
    price: 37999,
    category: "Electronics",
    brand: "Vista",
    images: [imageUrl("photo-1516035069371-29a1b244cc32")],
    stock: 8
  },
  {
    name: "City Runner Sneakers",
    description: "Cushioned, lightweight sneakers designed for comfortable commutes and weekend walks.",
    sku: "SN-4001",
    price: 4599,
    category: "Footwear",
    brand: "Northline",
    images: [imageUrl("photo-1542291026-7eec264c27ff")],
    stock: 18
  },
  {
    name: "Everyday Carry Backpack",
    description: "A durable, organized backpack with padded laptop storage and room for daily essentials.",
    sku: "BP-5001",
    price: 2499,
    category: "Accessories",
    brand: "Fieldwork",
    images: [imageUrl("photo-1553062407-98eeb64c6a62")],
    stock: 22
  },
  {
    name: "Ceramic Travel Mug",
    description: "A reusable insulated mug with a comfortable grip for coffee on the move.",
    sku: "TM-6001",
    price: 899,
    category: "Home & Living",
    brand: "Daymark",
    images: [imageUrl("photo-1514228742587-6b1558fcca3d")],
    stock: 35
  }
];

const seedDemoProducts = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is required to seed demo products");
  }

  await mongoose.connect(process.env.MONGO_URI);
  const admin = await User.findOne({ role: "admin", isActive: true }).select("_id");

  if (!admin) {
    throw new Error("An active admin account is required to seed demo products");
  }

  let inserted = 0;
  let refreshed = 0;

  for (const productData of demoProducts) {
    const existing = await Product.findOne({ sku: productData.sku });

    if (existing) {
      existing.images = productData.images;
      await existing.save();
      refreshed += 1;
      continue;
    }

    await Product.create({
      ...productData,
      createdBy: admin._id
    });
    inserted += 1;
  }

  console.log(`Demo catalog ready: ${inserted} products added, ${refreshed} existing products refreshed.`);
};

seedDemoProducts()
  .catch((error) => {
    console.error("Demo product seeding failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
