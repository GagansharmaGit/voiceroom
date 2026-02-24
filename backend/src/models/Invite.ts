import { Schema, model, Document, Types } from "mongoose";

export interface IInvite extends Document {
  room: Types.ObjectId;
  inviter: Types.ObjectId;
  inviteeEmail: string;
  inviteeId?: Types.ObjectId;
  status: "pending" | "accepted" | "declined";
  token: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const inviteSchema = new Schema<IInvite>(
  {
    room: { type: Schema.Types.ObjectId, ref: "Room", required: true },
    inviter: { type: Schema.Types.ObjectId, ref: "User", required: true },
    inviteeEmail: { type: String, required: true, lowercase: true },
    inviteeId: { type: Schema.Types.ObjectId, ref: "User" },
    status: {
      type: String,
      enum: ["pending", "accepted", "declined"],
      default: "pending",
    },
    token: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

inviteSchema.index({ token: 1 });
inviteSchema.index({ inviteeEmail: 1 });
inviteSchema.index({ expiresAt: 1 });

export const Invite = model<IInvite>("Invite", inviteSchema);
