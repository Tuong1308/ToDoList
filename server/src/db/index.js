/**
 * MongoDB connection setup (via Mongoose).
 *
 * Kept isolated in this one module — same principle as before when this
 * project used a JSON-file store: nothing outside this file needs to know
 * *how* data is persisted. Swapping to a different MongoDB driver, adding
 * connection pooling options, or pointing at Atlas instead of a local
 * instance only means editing this file.
 */
const mongoose = require("mongoose");

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/tododb";

async function connectDB() {
  mongoose.set("strictQuery", true);
  await mongoose.connect(MONGODB_URI);
  console.log(`✅ Connected to MongoDB at ${MONGODB_URI}`);
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB, MONGODB_URI };