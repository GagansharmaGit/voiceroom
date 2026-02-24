import { Router, Response } from "express";
import { User } from "../models/User.js";
import { AuthRequest } from "../middleware/auth.js";
import logger from "../utils/logger.js";

const router = Router();

// Get user profile
router.get("/profile/:userId", async (req: AuthRequest, res: Response) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId).select("-__v");
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json(user);
  } catch (error) {
    logger.error("Get profile error:", error);
    res.status(500).json({ error: "Failed to fetch profile" });
  }
});

// Update user profile
router.patch("/profile", async (req: AuthRequest, res: Response) => {
  try {
    const { name, bio, phone } = req.body;

    const user = await User.findByIdAndUpdate(
      req.userId,
      { name, bio, phone },
      { new: true }
    );

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.json(user);
  } catch (error) {
    logger.error("Update profile error:", error);
    res.status(500).json({ error: "Failed to update profile" });
  }
});

// Get contacts (users who called with)
router.get("/contacts", async (req: AuthRequest, res: Response) => {
  try {
    // Get all rooms the user participated in
    const { Room } = await import("../models/Room.js");
    const rooms = await Room.find({
      $or: [{ createdBy: req.userId }, { participants: req.userId }],
    }).populate("participants", "name email avatar");

    // Extract unique participants
    const contacts = new Map();
    rooms.forEach((room) => {
      room.participants.forEach((participant: any) => {
        if (participant._id.toString() !== req.userId) {
          contacts.set(participant._id.toString(), participant);
        }
      });
      if (room.createdBy._id.toString() !== req.userId) {
        contacts.set(room.createdBy._id.toString(), room.createdBy);
      }
    });

    res.json(Array.from(contacts.values()));
  } catch (error) {
    logger.error("Get contacts error:", error);
    res.status(500).json({ error: "Failed to fetch contacts" });
  }
});

// Search users
router.get("/search", async (req: AuthRequest, res: Response) => {
  try {
    const { q } = req.query;

    if (!q || typeof q !== "string") {
      res.status(400).json({ error: "Search query required" });
      return;
    }

    const users = await User.find({
      $or: [
        { name: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
      ],
    })
      .select("name email avatar")
      .limit(10);

    res.json(users);
  } catch (error) {
    logger.error("Search users error:", error);
    res.status(500).json({ error: "Failed to search users" });
  }
});

export const userRoutes = router;
