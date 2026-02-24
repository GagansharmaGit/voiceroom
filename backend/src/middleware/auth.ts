import { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt.js";
import logger from "../utils/logger.js";

export interface AuthRequest extends Request {
  userId?: string;
  email?: string;
}

export function verifyJWT(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      res.status(401).json({ error: "Missing or invalid authorization header" });
      return;
    }

    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);

    if (!payload) {
      res.status(401).json({ error: "Invalid or expired token" });
      return;
    }

    req.userId = payload.userId;
    req.email = payload.email;
    next();
  } catch (error) {
    logger.error("JWT verification error:", error);
    res.status(401).json({ error: "Authentication failed" });
  }
}

export function verifyJWTOptional(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      next();
      return;
    }

    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);

    if (payload) {
      req.userId = payload.userId;
      req.email = payload.email;
    }

    next();
  } catch (error) {
    logger.warn("Optional JWT verification failed:", error);
    next();
  }
}
