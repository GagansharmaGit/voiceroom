import { Schema, model, Document, Types } from "mongoose";

export interface IRecordingRequest extends Document {
    roomCode: string;
    userId: Types.ObjectId;
    status: "pending" | "approved" | "rejected";
    createdAt: Date;
    updatedAt: Date;
}

const recordingRequestSchema = new Schema<IRecordingRequest>(
    {
        roomCode: { type: String, required: true, index: true },
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending",
        },
    },
    { timestamps: true }
);

// Unique request per user per room
recordingRequestSchema.index({ roomCode: 1, userId: 1 }, { unique: true });

export const RecordingRequest = model<IRecordingRequest>(
    "RecordingRequest",
    recordingRequestSchema
);
