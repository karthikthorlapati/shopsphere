require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../src/models/User");

const accounts = [
  {
    key: "DEMO_CUSTOMER",
    role: "customer",
    name: "Demo Customer"
  },
  {
    key: "DEMO_ADMIN",
    role: "admin",
    name: "Demo Administrator"
  }
];

const seedDemoAccounts = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is required");
  }

  await mongoose.connect(process.env.MONGO_URI);

  for (const account of accounts) {
    const email = process.env[`${account.key}_EMAIL`]?.trim().toLowerCase();
    const password = process.env[`${account.key}_PASSWORD`];

    if (!email || !password) {
      throw new Error(
        `${account.key}_EMAIL and ${account.key}_PASSWORD are required`
      );
    }
    if (password.length < 8) {
      throw new Error(`${account.key}_PASSWORD must be at least 8 characters`);
    }

    const existing = await User.findOne({ email }).select("+password");
    if (existing) {
      console.log(`Kept existing account: ${email}`);
      continue;
    }

    await User.create({
      name: account.name,
      email,
      password: await bcrypt.hash(password, 12),
      role: account.role
    });
    console.log(`Created ${account.role} account: ${email}`);
  }
};

seedDemoAccounts()
  .then(() => mongoose.disconnect())
  .catch(async (error) => {
    console.error(`Demo seed failed: ${error.message}`);
    await mongoose.disconnect();
    process.exit(1);
  });
