import { Schema, model, Document, Types } from "mongoose";

export interface IRoom extends Document {
  name: string;
  roomCode: string; // Unique identifier for room
  description?: string;
  createdBy: Types.ObjectId;
  participants: Types.ObjectId[];
  scheduledTime?: Date;
  calendarEventId?: string; // Google Calendar event ID
  recordingUrl?: string;
  maxParticipants: number;
  isActive: boolean;
  isDeleted: boolean;
  isPrivate: boolean;
  metadata: {
    duration?: number;
    recordingStarted?: Date;
    recordingEnded?: Date;
    peakParticipants: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const roomSchema = new Schema<IRoom>(
  {
    name: { type: String, required: true },
    roomCode: { type: String, required: true, unique: true, index: true },
    description: String,
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    participants: [{ type: Schema.Types.ObjectId, ref: "User" }],
    scheduledTime: Date,
    calendarEventId: String,
    recordingUrl: String,
    maxParticipants: { type: Number, default: 100 },
    isActive: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
    isPrivate: { type: Boolean, default: false },
    metadata: {
      duration: Number,
      recordingStarted: Date,
      recordingEnded: Date,
      peakParticipants: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

roomSchema.index({ roomCode: 1 });
roomSchema.index({ createdBy: 1 });
roomSchema.index({ scheduledTime: 1 });

export const Room = model<IRoom>("Room", roomSchema);
