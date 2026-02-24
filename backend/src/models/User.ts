import { Schema, model, Document } from "mongoose";

export interface IUser extends Document {
  email: string;
  name: string;
  avatar?: string;
  provider: "google" | "github" | "local";
  providerId?: string;
  bio?: string;
  phone?: string;
  googleAccessToken?: string;
  googleRefreshToken?: string;
  googleTokenExpires?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true },
    name: { type: String, required: true },
    avatar: String,
    provider: {
      type: String,
      enum: ["google", "github", "local"],
      default: "local",
    },
    providerId: String,
    bio: String,
    phone: String,
    googleAccessToken: String,
    googleRefreshToken: String,
    googleTokenExpires: Date,
  },
  { timestamps: true }
);

// Index for faster queries
userSchema.index({ email: 1 });
userSchema.index({ providerId: 1 });

export const User = model<IUser>("User", userSchema);
