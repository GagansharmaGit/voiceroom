import mongoose, { Schema, Document } from "mongoose";

export interface IReaction {
  emoji: string;
  userIds: string[];
}

export interface IMessage {
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  timestamp: Date;
  isSystemMessage?: boolean;
  reactions?: IReaction[];
}

export interface IChat extends Document {
  roomId: string;
  messages: IMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const reactionSchema = new Schema({
  emoji: { type: String, required: true },
  userIds: [{ type: String }],
});

const messageSchema = new Schema({
  userId: { type: String, required: true },
  userName: { type: String, required: true },
  userAvatar: { type: String },
  content: { type: String, required: true, maxlength: 5000 },
  timestamp: { type: Date, default: Date.now },
  isSystemMessage: { type: Boolean, default: false },
  reactions: [reactionSchema],
});

const chatSchema = new Schema(
  {
    roomId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    messages: [messageSchema],
  },
  {
    timestamps: true,
  }
);

// Index for efficient message queries
chatSchema.index({ roomId: 1, "messages.timestamp": -1 });

// Limit messages to last 100 (optional, for memory efficiency)
chatSchema.pre("save", function (next) {
  if (this.messages.length > 1000) {
    (this as any).messages = this.messages.slice(-1000);
  }
  next();
});

export const Chat = mongoose.model<IChat>("Chat", chatSchema);
