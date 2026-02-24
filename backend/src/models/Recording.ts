import { Schema, model, Document, Types } from "mongoose";

export interface IRecording extends Document {
    roomCode: string;
    room: Types.ObjectId;
    uploadedBy: Types.ObjectId;
    filename: string;
    fileUrl: string;
    fileSizeBytes: number;
    durationSeconds?: number;
    mimeType: string;
    createdAt: Date;
    updatedAt: Date;
}

const recordingSchema = new Schema<IRecording>(
    {
        roomCode: { type: String, required: true, index: true },
        room: { type: Schema.Types.ObjectId, ref: "Room", required: true },
        uploadedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
        filename: { type: String, required: true },
        fileUrl: { type: String, required: true },
        fileSizeBytes: { type: Number, default: 0 },
        durationSeconds: { type: Number },
        mimeType: { type: String, default: "audio/webm" },
    },
    { timestamps: true }
);

export const Recording = model<IRecording>("Recording", recordingSchema);
