import express, { Express, Request, Response } from "express";
import dotenv from "dotenv";

// Load environment variables FIRST before anything else
dotenv.config();

import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";
import passport from "passport";
import session from "express-session";
import { Server as SocketIOServer, Socket } from "socket.io";
import { createServer } from "http";
import { createClient, RedisClientType } from "redis"; // Added this import
import { connectMongoDB } from "./db/mongodb.js";
import { connectRedis } from "./db/redis.js";
import { authRoutes } from "./routes/auth.js";
import { roomRoutes } from "./routes/rooms.js";
import { userRoutes } from "./routes/users.js";
import { calendarRoutes } from "./routes/calendar.js";
import { chatRoutes } from "./routes/chat.js";
import { recordingRequestRoutes } from "./routes/recordingRequests.js";
import { submissionRoutes } from "./routes/submissions.js";
import { setupSocketHandlers } from "./socket/handlers.js";
import { verifyJWT } from "./middleware/auth.js";
import { verifyAccessToken } from "./utils/jwt.js";
import logger from "./utils/logger.js";

// Import Passport strategies after dotenv is loaded
import path from "path";
import { fileURLToPath } from "url";
import("./config/passport.js").catch((err) => {
  logger.error("Failed to load Passport config:", err);
});

import { config } from "./config/env.js";

const app: Express = express();
const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: {
    origin: config.frontendUrl,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware
app.use(helmet({
  contentSecurityPolicy: false, // For local development simplicity with dynamic content
}));
app.use(cors());
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

// Session middleware (required for Passport)
app.use(
  session({
    secret: config.session.secret,
    resave: false,
    saveUninitialized: true,
    cookie: {
      secure: config.env === "production",
      httpOnly: true,
      sameSite: "lax",
    },
  })
);

// Passport middleware
app.use(passport.initialize());
app.use(passport.session());

// Rate limiting
// Global: generous limit to allow normal app usage (dashboard, rooms, socket)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000,                 // 1000 requests per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, please slow down." },
});
app.use(limiter);

// Stricter rate limit on auth routes only (brute-force protection)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,                   // 30 auth attempts per window per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many auth attempts, please try again later." },
});

// Logging (after other middleware to avoid issues)
app.use(pinoHttp({ logger }));

// Root route
app.get("/", (req: Request, res: Response) => {
  res.json({
    message: "🚀 VCFE Backend API",
    version: "1.0.0",
    status: "running",
    endpoints: {
      health: "/health",
      auth: "/auth",
      rooms: "/api/rooms",
      users: "/api/users",
      chat: "/api/chat",
      calendar: "/api/calendar",
    },
  });
});

// Health check
app.get("/health", (req: Request, res: Response) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Routes
app.use("/auth", authLimiter, authRoutes);
app.use("/api/rooms", verifyJWT, roomRoutes);
app.use("/api/recording-requests", verifyJWT, recordingRequestRoutes);
app.use("/api/users", verifyJWT, userRoutes);
app.use("/api/calendar", calendarRoutes);
app.use("/api/chat", verifyJWT, chatRoutes);
app.use("/api/submissions", verifyJWT, submissionRoutes);

// Socket.IO auth middleware — require valid JWT to connect
io.use((socket, next) => {
  const token =
    socket.handshake.auth?.token ||
    (socket.handshake.headers?.authorization?.startsWith("Bearer ")
      ? socket.handshake.headers.authorization.slice(7)
      : null);
  if (!token) {
    return next(new Error("Authentication required"));
  }
  const payload = verifyAccessToken(token);
  if (!payload) {
    return next(new Error("Invalid or expired token"));
  }
  (socket as Socket & { userId?: string; email?: string }).userId = payload.userId;
  (socket as Socket & { userId?: string; email?: string }).email = payload.email;
  next();
});

// Socket.IO setup
setupSocketHandlers(io);

// Error handling
app.use((err: Error, req: Request, res: Response, next: any) => { // Corrected the signature
  logger.error(err);
  const requestId = (req as any).id || "unknown";
  res.status(500).json({
    error: err.message || "Internal Server Error",
    requestId,
  });
});

// Start server
const PORT = config.port;

async function startServer() {
  try {
    // Connect to databases
    await connectMongoDB();
    await connectRedis();

    httpServer.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`);
      logger.info(`📡 Socket.IO ready for WebRTC connections`);
    });
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();

export { app, httpServer, io };
