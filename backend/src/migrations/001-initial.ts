// Initial database migration
// Creates indexes and initial collections

import mongoose from "mongoose";
import { User } from "../models/User.js";
import { Room } from "../models/Room.js";
import { Invite } from "../models/Invite.js";
import { CallAnalytics } from "../models/CallAnalytics.js";
import logger from "../utils/logger.js";

async function migrate() {
  try {
    logger.info("Running initial migration...");

    // Create indexes
    await User.collection.createIndex({ email: 1 }, { unique: true });
    await User.collection.createIndex({ providerId: 1 });
    await Room.collection.createIndex({ roomCode: 1 }, { unique: true });
    await Room.collection.createIndex({ createdBy: 1 });
    await Room.collection.createIndex({ scheduledTime: 1 });
    await Invite.collection.createIndex({ token: 1 }, { unique: true });
    await Invite.collection.createIndex({ inviteeEmail: 1 });
    await Invite.collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 604800 }); // 7 days

    logger.info("✅ Migration completed successfully");
    process.exit(0);
  } catch (error) {
    logger.error("Migration failed:", error);
    process.exit(1);
  }
}

migrate();
