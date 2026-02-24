import { Router, Response } from "express";
import passport from "passport";
import { User } from "../models/User.js";
import { generateAccessToken, generateRefreshToken } from "../utils/jwt.js";
import { AuthRequest, verifyJWT } from "../middleware/auth.js";
import logger from "../utils/logger.js";
import { config } from "../config/env.js";

const router = Router();

// Google OAuth
router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email", "https://www.googleapis.com/auth/calendar.events"],
    accessType: "offline",
    prompt: "consent",
  })
);

router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: "/auth/failure" }),
  async (req: AuthRequest, res: Response) => {
    try {
      const user = req.user as any;
      if (!user) {
        res.redirect("/auth/failure");
        return;
      }

      const accessToken = generateAccessToken(user._id.toString(), user.email);
      const refreshToken = generateRefreshToken(user._id.toString());

      // Store refresh token in secure HTTP-only cookie
      res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: config.env === "production",
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
      });

      const frontendUrl = config.frontendUrl;
      res.redirect(
        `${frontendUrl}/auth/callback?token=${accessToken}&userId=${user._id}`
      );
    } catch (error) {
      logger.error("Google auth callback error:", error);
      res.redirect("/auth/failure");
    }
  }
);

// GitHub OAuth
router.get(
  "/github",
  passport.authenticate("github", {
    scope: ["user:email"],
  })
);

router.get(
  "/github/callback",
  passport.authenticate("github", { failureRedirect: "/auth/failure" }),
  async (req: AuthRequest, res: Response) => {
    try {
      const user = req.user as any;
      if (!user) {
        res.redirect("/auth/failure");
        return;
      }

      const accessToken = generateAccessToken(user._id.toString(), user.email);
      const refreshToken = generateRefreshToken(user._id.toString());

      res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: config.env === "production",
        sameSite: "lax",
        maxAge: 30 * 24 * 60 * 60 * 1000,
      });

      const frontendUrl = config.frontendUrl;
      res.redirect(
        `${frontendUrl}/auth/callback?token=${accessToken}&userId=${user._id}`
      );
    } catch (error) {
      logger.error("GitHub auth callback error:", error);
      res.redirect("/auth/failure");
    }
  }
);

// Refresh token endpoint
router.post("/refresh", (req: AuthRequest, res: Response) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    if (!refreshToken) {
      res.status(401).json({ error: "No refresh token" });
      return;
    }

    const payload = require("../utils/jwt.js").verifyRefreshToken(refreshToken);
    if (!payload) {
      res.status(401).json({ error: "Invalid refresh token" });
      return;
    }

    const user = require("../models/User.js").User.findById(payload.userId);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const newAccessToken = generateAccessToken(
      user._id.toString(),
      user.email
    );
    res.json({ accessToken: newAccessToken });
  } catch (error) {
    logger.error("Refresh token error:", error);
    res.status(500).json({ error: "Token refresh failed" });
  }
});

// Logout
router.post("/logout", (req: AuthRequest, res: Response) => {
  res.clearCookie("refreshToken");
  res.json({ message: "Logged out successfully" });
});

// Get current user
router.get("/me", verifyJWT, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId).select("-__v");
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    // Check if user is admin
    const isAdmin = config.adminEmails.includes(user.email.toLowerCase());

    logger.info(`🔍 [Auth] Fetching /me for ${user.email} (name: ${user.name})`);

    res.json({
      ...user.toObject(),
      isAdmin
    });
  } catch (error) {
    logger.error("Get user error:", error);
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

router.get("/failure", (req: AuthRequest, res: Response) => {
  res.status(401).json({ error: "Authentication failed" });
});

export const authRoutes = router;
