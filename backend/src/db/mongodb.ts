import mongoose from "mongoose";
import logger from "../utils/logger.js";

import { config } from "../config/env.js";

export async function connectMongoDB() {
  try {
    const uri = config.db.mongodbUri;

    await mongoose.connect(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });

    logger.info("✅ MongoDB connected successfully");

    mongoose.connection.on("error", (err) => {
      logger.error("MongoDB connection error:", err);
    });

    mongoose.connection.on("disconnected", () => {
      logger.warn("MongoDB disconnected");
    });
  } catch (error) {
    logger.error("MongoDB connection failed:", error);
    throw error;
  }
}

export function getMongoConnection() {
  return mongoose.connection;
}
