import express, { Router, Request, Response } from "express";
import { Chat } from "../models/Chat.js";
import logger from "../utils/logger.js";

export const chatRoutes: Router = express.Router();

// Get chat history for a room
chatRoutes.get("/:roomId", async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const { limit = 50, skip = 0 } = req.query;

    const chat = await Chat.findOne({ roomId });

    if (!chat) {
      return res.json({ messages: [] });
    }

    // Get paginated messages (most recent first)
    const messages = chat.messages
      .slice()
      .reverse()
      .slice(parseInt(skip as string) || 0, (parseInt(skip as string) || 0) + (parseInt(limit as string) || 50))
      .reverse();

    res.json({
      roomId,
      totalMessages: chat.messages.length,
      messages,
    });
  } catch (error) {
    logger.error("Error fetching chat history:", error);
    res.status(500).json({ error: "Failed to fetch chat history" });
  }
});

// Delete chat for a room (when room is deleted)
chatRoutes.delete("/:roomId", async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;

    await Chat.deleteOne({ roomId });

    res.json({ message: "Chat deleted successfully" });
  } catch (error) {
    logger.error("Error deleting chat:", error);
    res.status(500).json({ error: "Failed to delete chat" });
  }
});

// Export chat stats
chatRoutes.get("/:roomId/stats", async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;

    const chat = await Chat.findOne({ roomId });

    if (!chat) {
      return res.json({
        roomId,
        totalMessages: 0,
        userCount: 0,
        lastMessageTime: null,
      });
    }

    const userSet = new Set(chat.messages.map((msg) => msg.userId));

    res.json({
      roomId,
      totalMessages: chat.messages.length,
      userCount: userSet.size,
      lastMessageTime: chat.messages[chat.messages.length - 1]?.timestamp || null,
    });
  } catch (error) {
    logger.error("Error fetching chat stats:", error);
    res.status(500).json({ error: "Failed to fetch chat stats" });
  }
});
