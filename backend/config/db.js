const mongoose = require("mongoose");

// Connects Mongoose to MongoDB. Called once from server.js.
async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) {
    throw new Error("MONGO_URI is not set. Copy .env.example to .env and fill it in.");
  }
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log(`MongoDB connected (${mongoose.connection.host}/${mongoose.connection.name})`);
}

module.exports = connectDB;
