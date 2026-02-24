import { Schema, model, Document } from "mongoose";

export interface IMeetingRequest extends Document {
    email: string;
    date: Date;
    slot: string;
    title: string;
    status: 'pending' | 'sent';
    createdAt: Date;
    updatedAt: Date;
}

const meetingRequestSchema = new Schema<IMeetingRequest>(
    {
        email: { type: String, required: true, lowercase: true },
        date: { type: Date, required: true },
        slot: { type: String, required: true },
        title: { type: String, required: true },
        status: {
            type: String,
            enum: ['pending', 'sent'],
            default: 'pending',
        },
    },
    { timestamps: true }
);

// Index for faster queries if needed
meetingRequestSchema.index({ email: 1 });
meetingRequestSchema.index({ date: 1 });

export const MeetingRequest = model<IMeetingRequest>("MeetingRequest", meetingRequestSchema);
