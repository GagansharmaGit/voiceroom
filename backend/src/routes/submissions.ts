import express, { Request, Response } from "express";
import { Submission } from "../models/Submission.js";
import logger from "../utils/logger.js";

const router = express.Router();

// Create a feedback submission
router.post("/", async (req: Request, res: Response) => {
    try {
        const { type, title, description } = req.body;
        const userId = (req as any).user?._id;

        if (!userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        if (!type || !title || !description) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        if (!["feature", "bug"].includes(type)) {
            return res.status(400).json({ error: "Invalid submission type" });
        }

        const submission = new Submission({
            userId,
            type,
            title,
            description,
        });

        await submission.save();
        logger.info(`Feedback submitted: ${type} - ${title} by ${userId}`);

        res.status(201).json({ message: "Submission successful", submission });
    } catch (error) {
        logger.error("Error creating submission:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

export const submissionRoutes = router;
