import jwt, { JwtPayload } from "jsonwebtoken";
import { config } from "../config/env.js";

export interface TokenPayload extends JwtPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

export function generateAccessToken(userId: string, email: string): string {
  return jwt.sign(
    { userId, email },
    config.jwt.secret,
    {
      expiresIn: config.jwt.expiry,
    } as jwt.SignOptions
  );
}

export function generateRefreshToken(userId: string): string {
  return jwt.sign(
    { userId },
    config.jwt.refreshSecret,
    {
      expiresIn: config.jwt.refreshExpiry,
    } as jwt.SignOptions
  );
}

export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, config.jwt.secret) as TokenPayload;
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, config.jwt.refreshSecret) as TokenPayload;
  } catch {
    return null;
  }
}
