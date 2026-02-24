import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { Strategy as GitHubStrategy } from "passport-github2";
import { User } from "../models/User.js";
import logger from "../utils/logger.js";
import { config } from "../config/env.js";

// Google OAuth Strategy
passport.use(
  new GoogleStrategy(
    {
      clientID: config.oauth.google.clientId,
      clientSecret: config.oauth.google.clientSecret,
      callbackURL: config.oauth.google.callbackUrl,
    },
    async (accessToken: string, refreshToken: string, profile: any, done: (err: any, user?: any) => void) => {
      try {
        let user = await User.findOne({ providerId: (profile as any).id, provider: "google" });

        const email = (profile as any).emails?.[0]?.value;
        const name = (profile as any).displayName || (profile as any).name?.givenName || email?.split("@")[0] || "User";

        // Calculate token expiration (default 1 hour if not provided)
        const expiresAt = new Date(Date.now() + 3600 * 1000);

        if (!user) {
          user = new User({
            email,
            name,
            avatar: (profile as any).photos?.[0]?.value,
            provider: "google",
            providerId: (profile as any).id,
            googleAccessToken: accessToken,
            googleRefreshToken: refreshToken,
            googleTokenExpires: expiresAt,
          });
          await user.save();
          logger.info(`New user created via Google: ${user.email} (Name: ${user.name})`);
        } else {
          // Update tokens for existing user
          user.googleAccessToken = accessToken;
          if (refreshToken) {
            user.googleRefreshToken = refreshToken;
          }
          user.googleTokenExpires = expiresAt;

          if (user.name === "User" && name !== "User") {
            user.name = name;
          }
          await user.save();
          logger.info(`Updated tokens and profile for Google user: ${user.email}`);
        }

        return done(null, user);
      } catch (error) {
        logger.error("Google auth error:", error);
        return done(error as Error);
      }
    }
  )
);

// GitHub OAuth Strategy
passport.use(
  new GitHubStrategy(
    {
      clientID: config.oauth.github.clientId,
      clientSecret: config.oauth.github.clientSecret,
      callbackURL: config.oauth.github.callbackUrl,
    },
    async (accessToken: string, refreshToken: string, profile: any, done: (err: any, user?: any) => void) => {
      try {
        let user = await User.findOne({ providerId: (profile as any).id, provider: "github" });

        const email = (profile as any).emails?.[0]?.value;
        const name = (profile as any).displayName || (profile as any).username || email?.split("@")[0] || "User";

        if (!user) {
          user = new User({
            email,
            name,
            avatar: (profile as any).photos?.[0]?.value,
            provider: "github",
            providerId: (profile as any).id,
          });
          await user.save();
          logger.info(`New user created via GitHub: ${user.email} (Name: ${user.name})`);
        } else if (user.name === "User" && name !== "User") {
          // Self-correction
          user.name = name;
          await user.save();
          logger.info(`Updated generic name for GitHub user ${user.email} to: ${name}`);
        }

        return done(null, user);
      } catch (error) {
        logger.error("GitHub auth error:", error);
        return done(error as Error);
      }
    }
  )
);

// Serialize user for session
passport.serializeUser((user: any, done: (err: any, id?: any) => void) => {
  done(null, user._id);
});

// Deserialize user from session
passport.deserializeUser(async (id: string, done: (err: any, user?: any) => void) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error);
  }
});

export default passport;
