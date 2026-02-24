// Database seeding script for development

import { connectMongoDB } from "../db/mongodb.js";
import { User } from "../models/User.js";
import { Room } from "../models/Room.js";
import { generateRoomCode } from "../utils/generators.js";
import logger from "../utils/logger.js";

async function seed() {
  try {
    await connectMongoDB();

    logger.info("🌱 Seeding database...");

    // Clear existing data (dev only)
    await User.deleteMany({});
    await Room.deleteMany({});

    // Create test users
    const testUser1 = await User.create({
      email: "alice@example.com",
      name: "Alice Johnson",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Alice",
      provider: "google",
      providerId: "google_alice_123",
    });

    const testUser2 = await User.create({
      email: "bob@example.com",
      name: "Bob Smith",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Bob",
      provider: "github",
      providerId: "github_bob_456",
    });

    logger.info(`✅ Created ${2} test users`);

    // Create test rooms
    const room1 = await Room.create({
      name: "Team Standup",
      roomCode: generateRoomCode(),
      description: "Daily team sync",
      createdBy: testUser1._id,
      participants: [testUser1._id, testUser2._id],
      maxParticipants: 50,
      isActive: false,
    });

    const room2 = await Room.create({
      name: "1-on-1 with Manager",
      roomCode: generateRoomCode(),
      description: "Weekly check-in",
      createdBy: testUser2._id,
      participants: [testUser2._id],
      scheduledTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
      maxParticipants: 10,
      isActive: false,
    });

    logger.info(`✅ Created ${2} test rooms`);

    logger.info("🌱 Seeding completed successfully!");
    process.exit(0);
  } catch (error) {
    logger.error("Seeding failed:", error);
    process.exit(1);
  }
}

seed();
