import crypto from "crypto";
import { v4 as uuidv4 } from "uuid";

export function generateRoomCode(): string {
  // Generate a short, memorable room code like "ABCD1234"
  return crypto.randomBytes(4).toString("hex").toUpperCase();
}

export function generateInviteToken(): string {
  return uuidv4();
}

export function generateShortCode(): string {
  // For shareable links: like TinyURL style
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
