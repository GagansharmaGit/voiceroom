import { Router, Response } from "express";
import { RecordingRequest } from "../models/RecordingRequest.js";
import { Room } from "../models/Room.js";
import { AuthRequest } from "../middleware/auth.js";
import logger from "../utils/logger.js";

const router = Router();

// Request access to a recording
router.post("/request", async (req: AuthRequest, res: Response) => {
    try {
        const { roomCode } = req.body;
        if (!roomCode) {
            res.status(400).json({ error: "Room code is required" });
            return;
        }

        const request = new RecordingRequest({
            roomCode,
            userId: req.userId,
            status: "pending",
        });

        await request.save();
        res.status(201).json(request);
    } catch (error: any) {
        if (error.code === 11000) {
            res.status(400).json({ error: "Request already exists" });
            return;
        }
        logger.error("Create recording request error:", error);
        res.status(500).json({ error: "Failed to create request" });
    }
});

// Get my requests
router.get("/my-requests", async (req: AuthRequest, res: Response) => {
    try {
        const requests = await RecordingRequest.find({ userId: req.userId });
        res.json(requests);
    } catch (error) {
        logger.error("Get my requests error:", error);
        res.status(500).json({ error: "Failed to fetch requests" });
    }
});

// Get all pending requests for rooms owned by the user
router.get("/pending/all", async (req: AuthRequest, res: Response) => {
    try {
        const myRooms = await Room.find({ createdBy: req.userId });
        const roomCodes = myRooms.map(r => r.roomCode);

        const requests = await RecordingRequest.find({
            roomCode: { $in: roomCodes },
            status: "pending",
        }).populate("userId", "name email");

        res.json(requests);
    } catch (error) {
        logger.error("Get all pending requests error:", error);
        res.status(500).json({ error: "Failed to fetch requests" });
    }
});

// Get pending requests for a room (Owner only)
router.get("/room/:roomCode/pending", async (req: AuthRequest, res: Response) => {
    try {
        const { roomCode } = req.params;
        const room = await Room.findOne({ roomCode });

        if (!room) {
            res.status(404).json({ error: "Room not found" });
            return;
        }

        if (room.createdBy.toString() !== req.userId) {
            res.status(403).json({ error: "Unauthorized" });
            return;
        }

        const requests = await RecordingRequest.find({
            roomCode,
            status: "pending",
        }).populate("userId", "name email");

        res.json(requests);
    } catch (error) {
        logger.error("Get pending requests error:", error);
        res.status(500).json({ error: "Failed to fetch requests" });
    }
});

// Approve/Reject a request (Owner only)
router.patch("/:requestId", async (req: AuthRequest, res: Response) => {
    try {
        const { status } = req.body;
        if (!["approved", "rejected"].includes(status)) {
            res.status(400).json({ error: "Invalid status" });
            return;
        }

        const request = await RecordingRequest.findById(req.params.requestId);
        if (!request) {
            res.status(404).json({ error: "Request not found" });
            return;
        }

        const room = await Room.findOne({ roomCode: request.roomCode });
        if (!room || room.createdBy.toString() !== req.userId) {
            res.status(403).json({ error: "Unauthorized" });
            return;
        }

        request.status = status;
        await request.save();

        res.json(request);
    } catch (error) {
        logger.error("Update request error:", error);
        res.status(500).json({ error: "Failed to update request" });
    }
});

// Get all available recordings for the user (Owned or Approved)
router.get("/available", async (req: AuthRequest, res: Response) => {
    try {
        // 1. Recordings for rooms owned by the user
        const ownedRooms = await Room.find({
            createdBy: req.userId,
            recordingUrl: { $exists: true, $ne: null },
            isDeleted: { $ne: true }
        });

        // 2. Recordings for rooms where user has an approved request
        const approvedRequests = await RecordingRequest.find({
            userId: req.userId,
            status: "approved"
        });
        const approvedRoomCodes = approvedRequests.map(r => r.roomCode);

        const approvedRooms = await Room.find({
            roomCode: { $in: approvedRoomCodes },
            recordingUrl: { $exists: true, $ne: null },
            isDeleted: { $ne: true }
        });

        // Merge and remove duplicates
        const allRooms = [...ownedRooms];
        approvedRooms.forEach(ar => {
            if (!allRooms.some(r => r.roomCode === ar.roomCode)) {
                allRooms.push(ar);
            }
        });

        res.json(allRooms);
    } catch (error) {
        logger.error("Get available recordings error:", error);
        res.status(500).json({ error: "Failed to fetch available recordings" });
    }
});

export const recordingRequestRoutes = router;
