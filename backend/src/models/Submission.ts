import mongoose, { Schema, Document } from "mongoose";

export interface ISubmission extends Document {
    userId: mongoose.Types.ObjectId;
    type: "feature" | "bug";
    title: string;
    description: string;
    status: "pending" | "reviewed" | "resolved";
    createdAt: Date;
    updatedAt: Date;
}

const SubmissionSchema: Schema = new Schema(
    {
        userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        type: { type: String, enum: ["feature", "bug"], required: true },
        title: { type: String, required: true },
        description: { type: String, required: true },
        status: {
            type: String,
            enum: ["pending", "reviewed", "resolved"],
            default: "pending",
        },
    },
    { timestamps: true }
);

export const Submission = mongoose.model<ISubmission>("Submission", SubmissionSchema);
