import { Schema, model, Document, Types } from "mongoose";

export interface ICallAnalytics extends Document {
  room: any;
  participants: Array<{
    userId: any;
    name: string;
    joinedAt: Date;
    leftAt: Date;
    duration: number;
  }>;
  totalDuration: number;
  recordingUrl?: string;
  peakParticipants: number;
  syncErrors?: string[];
  createdAt: Date;
}

const callAnalyticsSchema = new Schema<ICallAnalytics>(
  {
    room: { type: Schema.Types.ObjectId, ref: "Room", required: true },
    participants: [
      {
        userId: { type: Schema.Types.ObjectId, ref: "User" },
        name: String,
        joinedAt: Date,
        leftAt: Date,
        duration: Number,
      },
    ],
    totalDuration: Number,
    recordingUrl: String,
    peakParticipants: Number,
    syncErrors: [String],
  },
  { timestamps: true }
);

export const CallAnalytics = model<ICallAnalytics>(
  "CallAnalytics",
  callAnalyticsSchema
);
