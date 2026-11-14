// Creates (or promotes) the admin account from .env values.   Run:  npm run seed:admin
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");

(async () => {
  const { ADMIN_USERNAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_USERNAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error("Set ADMIN_USERNAME, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env first.");
    process.exit(1);
  }
  await connectDB();
  let user = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() }).select("+password");
  if (user) {
    user.role = "admin";
    await user.save();
    console.log(`Existing user ${user.email} promoted to admin.`);
  } else {
    user = await User.create({ username: ADMIN_USERNAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: "admin" });
    console.log(`Admin created: ${user.email}`);
  }
  await mongoose.disconnect();
})().catch((e) => { console.error(e.message); process.exit(1); });
