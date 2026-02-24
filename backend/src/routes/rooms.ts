import { Router, Response } from "express";
import { Room } from "../models/Room.js";
import { CallAnalytics } from "../models/CallAnalytics.js";
import { AuthRequest } from "../middleware/auth.js";
import { generateRoomCode } from "../utils/generators.js";
import { User } from "../models/User.js";
import { getRedisClient } from "../db/redis.js";
import logger from "../utils/logger.js";
import { uploadRecording } from "../middleware/upload.js";
import { Recording } from "../models/Recording.js";

import { config } from "../config/env.js";

const router = Router();

const isAdmin = (email?: string): boolean => {
  if (!email) return false;
  return config.adminEmails.includes(email.toLowerCase());
};

// Create a new room
router.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const { name, description, scheduledTime, maxParticipants, isPrivate } = req.body;

    // Check for duplicate room name for this user
    const existingRoom = await Room.findOne({
      name: { $regex: new RegExp(`^${name}$`, "i") },
      createdBy: req.userId,
      isDeleted: { $ne: true }
    });

    if (existingRoom) {
      return res.status(400).json({ error: "A room with this name already exists in your account." });
    }

    const room = new Room({
      name,
      description,
      roomCode: generateRoomCode(),
      createdBy: req.userId,
      scheduledTime: scheduledTime ? new Date(scheduledTime) : undefined,
      maxParticipants: maxParticipants || 100,
      isActive: false,
      isPrivate: !!isPrivate,
    });

    await room.save();

    // Cache room in Redis
    const redis = getRedisClient();
    await redis.set(
      `room:${room.roomCode}`,
      JSON.stringify({
        id: room._id,
        name: room.name,
        participants: [],
        isActive: false,
        isPrivate: !!isPrivate,
      }),
      {
        EX: 24 * 60 * 60, // 24 hour expiry
      }
    );

    res.status(201).json({
      room,
      shareLink: `${config.frontendUrl}/join/${room.roomCode}`,
    });
  } catch (error) {
    logger.error("Create room error:", error);
    res.status(500).json({ error: "Failed to create room" });
  }
});

// Get room by code
router.get("/:roomCode", async (req: AuthRequest, res: Response) => {
  try {
    const { roomCode } = req.params;
    const normalizedCode = roomCode.toUpperCase();

    // Try to get from Redis cache first
    const redis = getRedisClient();
    const cachedRoom = await redis.get(`room:${normalizedCode}`);
    if (cachedRoom) {
      const parsedRoom = JSON.parse(cachedRoom);
      if (parsedRoom.isDeleted) {
        return res.status(404).json({ error: "Room not found" });
      }
      return res.json(parsedRoom);
    }

    // Get from MongoDB
    let room = await Room.findOne({
      roomCode: normalizedCode,
      isDeleted: { $ne: true }
    })
      .populate("createdBy", "name email avatar")
      .populate("participants", "name email avatar");

    // Fallback: If not found by code, check if it's a valid ObjectId and try finding by _id
    if (!room && /^[0-9a-fA-F]{24}$/.test(roomCode)) {
      room = await Room.findOne({
        _id: roomCode,
        isDeleted: { $ne: true }
      })
        .populate("createdBy", "name email avatar")
        .populate("participants", "name email avatar");
    }

    if (!room) {
      res.status(404).json({ error: "Room not found" });
      return;
    }

    // Cache it
    await redis.set(`room:${room.roomCode}`, JSON.stringify(room), {
      EX: 24 * 60 * 60,
    });

    res.json(room);
  } catch (error) {
    logger.error("Get room error:", error);
    res.status(500).json({ error: "Failed to fetch room" });
  }
});

// Get my rooms
router.get("/user/my-rooms", async (req: AuthRequest, res: Response) => {
  try {
    const rooms = await Room.find({
      createdBy: req.userId,
      isDeleted: { $ne: true }
    })
      .populate("createdBy", "name email avatar")
      .sort({ createdAt: -1 });

    res.json(rooms);
  } catch (error) {
    logger.error("Get user rooms error:", error);
    res.status(500).json({ error: "Failed to fetch rooms" });
  }
});

// Update room
router.patch("/:roomId", async (req: AuthRequest, res: Response) => {
  try {
    const room = await Room.findOne({ _id: req.params.roomId, isDeleted: { $ne: true } });

    if (!room) {
      res.status(404).json({ error: "Room not found" });
      return;
    }

    const user = await require("../models/User.js").User.findById(req.userId);
    const userEmail = user?.email;

    if (room.createdBy.toString() !== req.userId && !isAdmin(userEmail)) {
      res.status(403).json({ error: "Unauthorized" });
      return;
    }

    Object.assign(room, req.body);
    await room.save();

    // Update cache
    const redis = getRedisClient();
    await redis.set(`room:${room.roomCode}`, JSON.stringify(room), {
      EX: 24 * 60 * 60,
    });

    res.json(room);
  } catch (error) {
    logger.error("Update room error:", error);
    res.status(500).json({ error: "Failed to update room" });
  }
});

// Delete room
router.delete("/:roomId", async (req: AuthRequest, res: Response) => {
  try {
    const room = await Room.findOne({ _id: req.params.roomId, isDeleted: { $ne: true } });

    if (!room) {
      res.status(404).json({ error: "Room not found" });
      return;
    }

    const userRecord = await User.findById(req.userId);
    const userEmail = userRecord?.email;

    if (room.createdBy.toString() !== req.userId && !isAdmin(userEmail)) {
      res.status(403).json({ error: "Unauthorized" });
      return;
    }

    const roomCode = room.roomCode;
    room.isDeleted = true;
    await room.save();

    // Remove from cache
    const redis = getRedisClient();
    await redis.del(`room:${roomCode}`);

    res.json({ message: "Room deleted successfully (soft delete)" });
  } catch (error) {
    logger.error("Delete room error:", error);
    res.status(500).json({ error: "Failed to delete room" });
  }
});

// Get room analytics
router.get("/:roomId/analytics", async (req: AuthRequest, res: Response) => {
  try {
    const { roomId } = req.params;

    const analytics = await CallAnalytics.findOne({ room: roomId });

    if (!analytics) {
      res.status(404).json({ error: "No analytics found" });
      return;
    }

    res.json(analytics);
  } catch (error) {
    logger.error("Get analytics error:", error);
    res.status(500).json({ error: "Failed to fetch analytics" });
  }
});

// Upload recording for a room
router.post("/:roomCode/recording", uploadRecording.single("audio"), async (req: AuthRequest, res: Response) => {
  try {
    const { roomCode } = req.params;
    if (!req.file) {
      res.status(400).json({ error: "No audio file uploaded" });
      return;
    }

    const room = await Room.findOne({ roomCode });
    if (!room) {
      res.status(404).json({ error: "Room not found" });
      return;
    }

    // Only host or owner can upload recording
    if (room.createdBy.toString() !== req.userId && !isAdmin((req as any).email)) {
      res.status(403).json({ error: "Unauthorized to upload recording" });
      return;
    }

    const recordingUrl = `/uploads/recordings/${req.file.filename}`;

    // ── Save Recording document to MongoDB ──
    const recording = new Recording({
      roomCode,
      room: room._id,
      uploadedBy: req.userId,
      filename: req.file.filename,
      fileUrl: recordingUrl,
      fileSizeBytes: req.file.size,
      mimeType: req.file.mimetype,
    });
    await recording.save();

    // Also keep URL on Room for backwards compatibility
    room.recordingUrl = recordingUrl;
    room.metadata = room.metadata || {};
    room.metadata.recordingStarted = room.metadata.recordingStarted || new Date();
    room.metadata.recordingEnded = new Date();
    await room.save();

    // Update Redis cache
    const redis = getRedisClient();
    await redis.set(`room:${room.roomCode}`, JSON.stringify(room), { EX: 24 * 60 * 60 });

    res.json({ message: "Recording saved to database successfully", recordingUrl, recordingId: recording._id });
  } catch (error) {
    logger.error("Upload recording error:", error);
    res.status(500).json({ error: "Failed to upload recording" });
  }
});

// ── List all recordings for the current user (owned or approved) ──
router.get("/user/recordings", async (req: AuthRequest, res: Response) => {
  try {
    const recordings = await Recording.find({ uploadedBy: req.userId })
      .populate("room", "name roomCode")
      .sort({ createdAt: -1 });
    res.json(recordings);
  } catch (error) {
    logger.error("List recordings error:", error);
    res.status(500).json({ error: "Failed to list recordings" });
  }
});

export const roomRoutes = router;
