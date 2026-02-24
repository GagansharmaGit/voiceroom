import { Server as SocketIOServer, Socket } from "socket.io";
import { Room } from "../models/Room.js";
import { Chat } from "../models/Chat.js";
import { User } from "../models/User.js";
import { getRedisClient } from "../db/redis.js";
import logger from "../utils/logger.js";
import { config } from "../config/env.js";

interface PollOption { text: string; votes: Set<string>; }
interface Poll { id: string; question: string; options: PollOption[]; isOpen: boolean; createdBy: string; }

interface RoomState {
  id: string;
  participants: Map<string, ParticipantInfo>;
  raisedHands: Set<string>;
  waitlist: Map<string, ParticipantInfo>;
  spectators: Set<string>;          // socketIds of listen-only users
  isActive: boolean;
  isLocked: boolean;
  isPrivate: boolean;
  password?: string;                // plain-text for dev; hash in prod
  hostSocketId: string | null;
  ownerId: string | null;
  polls: Map<string, Poll>;         // pollId -> Poll
  speakingSeconds: Map<string, number>; // userId -> seconds speaking
}

interface ParticipantInfo {
  userId: string;
  socketId: string;
  name: string;
  isProducer: boolean;
  isMuted: boolean;
  isSpectator: boolean;
  joinedAt: Date;
}

const rooms = new Map<string, RoomState>();
const activeRooms = new Set<string>();

export function setupSocketHandlers(io: SocketIOServer) {
  io.on("connection", (socket: Socket & { userId?: string; email?: string }) => {
    logger.info(`🔗 Client connected: ${socket.id}`);
    const isAdmin = config.adminEmails.includes(socket.email?.toLowerCase() || "");

    // User joins a room
    socket.on("join-room", async (data: { roomCode?: string; roomId?: string; userId?: string; name: string }) => {
      try {
        const roomCode = (data.roomCode ?? data.roomId)?.toUpperCase();
        let name = data.name;
        const socketUserId = (socket as any).userId;
        const userId = socketUserId ?? data.userId ?? socket.id;

        logger.info(`📥 [Socket] join-room request: roomCode=${roomCode}, providedName="${name}", socketUserId=${socketUserId}, userId=${userId}`);

        // Backend SOURCE OF TRUTH: If we have a socketUserId, ALWAYS fetch the real name from the DB
        // to override any fallback or stale name provided by the client.
        if (socketUserId) {
          try {
            const userObj = await User.findById(socketUserId);
            if (userObj?.name && userObj.name !== "User") {
              if (name !== userObj.name) {
                logger.info(`🔄 [Socket] Overriding client name "${name}" with DB name "${userObj.name}" for userId: ${socketUserId}`);
                name = userObj.name;
              }
            } else {
              logger.warn(`⚠️ [Socket] User ${socketUserId} found in DB but has no specific name; using provided name "${name}"`);
            }
          } catch (err) {
            logger.error(`❌ [Socket] Error fetching user for name source-of-truth:`, err);
          }
        }

        if (name === "User") {
          logger.warn(`⚠️ [Socket] User joining as "User" - name not found in DB or request for userId: ${userId}`);
        }

        if (!roomCode) {
          socket.emit("error", { message: "Room code required" });
          return;
        }

        // Get or create room state
        if (!rooms.has(roomCode)) {
          rooms.set(roomCode, {
            spectators: new Set(),
            polls: new Map(),
            speakingSeconds: new Map(),
            id: roomCode,
            participants: new Map(),
            raisedHands: new Set(),
            waitlist: new Map(),
            isActive: true,
            isLocked: false,
            isPrivate: false,
            hostSocketId: null,
            ownerId: null,
          });
        }

        const room = rooms.get(roomCode)!;

        // Populate ownerId if not present
        if (!room.ownerId) {
          const dbRoom = await Room.findOne({ roomCode });
          if (dbRoom) {
            room.ownerId = dbRoom.createdBy.toString();
            room.isPrivate = dbRoom.isPrivate;
          }
        }

        // Clean up any existing participant entry for the same userId
        for (const [sid, p] of room.participants.entries()) {
          if (p.userId === userId && sid !== socket.id) {
            room.participants.delete(sid);
            room.raisedHands.delete(sid);
            logger.info(`🧹 Cleaned up stale participant ${p.name} (${userId}) old socket ${sid}`);
          }
        }

        const participantInfo: ParticipantInfo = {
          userId,
          socketId: socket.id,
          name,
          isProducer: false,
          isMuted: false,
          isSpectator: false,
          joinedAt: new Date(),
        };

        // If room is locked OR private, add to waitlist instead of joining (admins bypass lock)
        const userEmail = (socket as any).email;
        const isOwner = room.ownerId === userId;
        const isHost = room.hostSocketId === socket.id;

        if ((room.isLocked || room.isPrivate) && !isAdmin(userEmail) && !isOwner && !isHost) {
          room.waitlist.set(socket.id, participantInfo);
          socket.emit("waiting-for-admission", { roomCode, message: room.isPrivate ? "Room is private. Waiting for host to admit you." : "Room is locked. Waiting for host to admit you." });
          const waitlistArr = Array.from(room.waitlist.entries()).map(([sid, p]) => ({ socketId: sid, name: p.name, userId: p.userId }));
          io.to(roomCode).emit("waitlist-updated", { count: room.waitlist.size, waitlist: waitlistArr });
          return;
        }

        const isFirstJoiner = room.participants.size === 0;
        if (isFirstJoiner) {
          room.hostSocketId = socket.id;
        }

        room.participants.set(socket.id, participantInfo);

        // Join socket to room
        socket.join(roomCode);

        // Notify others in room
        io.to(roomCode).emit("user-joined", {
          socketId: socket.id,
          userId,
          name,
          isMuted: participantInfo.isMuted,
          participants: Array.from(room.participants.values()),
          hostSocketId: room.hostSocketId,
          ownerId: room.ownerId,
          raisedHands: Array.from(room.raisedHands),
          isLocked: room.isLocked,
        });

        // Send all current participants + room state to new user
        socket.emit("room-users", Array.from(room.participants.values()));
        console.log(`📡 [Server] Sending room-state to ${name}. Raised hands:`, Array.from(room.raisedHands));
        socket.emit("room-state", {
          hostSocketId: room.hostSocketId,
          ownerId: room.ownerId,
          raisedHands: Array.from(room.raisedHands),
          isLocked: room.isLocked,
        });

        // Update MongoDB
        const dbRoom = await Room.findOne({ roomCode });
        if (dbRoom && !dbRoom.participants.includes(userId)) {
          dbRoom.participants.push(userId);
          dbRoom.isActive = true;
          await dbRoom.save();
        }

        // Cache room state
        const redis = getRedisClient();
        await redis.set(
          `room-state:${roomCode}`,
          JSON.stringify({
            participants: Array.from(room.participants.values()),
            isActive: true,
          })
        );

        logger.info(`👤 User ${name} joined room ${roomCode}`);
      } catch (error) {
        logger.error("Join room error:", error);
        socket.emit("error", { message: "Failed to join room" });
      }
    });

    // User leaves room
    socket.on("leave-room", async (data: { roomCode: string }) => {
      try {
        const roomCode = data.roomCode?.toUpperCase();
        socket.leave(roomCode);

        const room = rooms.get(roomCode);
        if (room) {
          room.participants.delete(socket.id);
          room.raisedHands.delete(socket.id);
          room.waitlist.delete(socket.id);

          // If host left, assign new host
          if (room.hostSocketId === socket.id && room.participants.size > 0) {
            room.hostSocketId = room.participants.keys().next().value ?? null;
          } else if (room.participants.size === 0) {
            room.hostSocketId = null;
          }

          io.to(roomCode).emit("user-left", {
            socketId: socket.id,
            participants: Array.from(room.participants.values()),
            hostSocketId: room.hostSocketId,
            raisedHands: Array.from(room.raisedHands),
          });

          // If room is empty, mark as inactive and prune from memory
          if (room.participants.size === 0) {
            room.isActive = false;
            room.isLocked = false;
            const dbRoom = await Room.findOne({ roomCode });
            if (dbRoom) {
              dbRoom.isActive = false;
              await dbRoom.save();
            }
            rooms.delete(roomCode);
            logger.info(`🧹 Room ${roomCode} pruned (empty)`);
          }

          // Update cache
          const redis = getRedisClient();
          await redis.set(
            `room-state:${roomCode}`,
            JSON.stringify({
              participants: Array.from(room.participants.values()),
              isActive: room.isActive,
            })
          );

          logger.info(`👤 User left room ${roomCode}`);
        }
      } catch (error) {
        logger.error("Leave room error:", error);
      }
    });

    // WebRTC signaling events
    socket.on("sending-signal", (data) => {
      const { userToSignal, callerId, signal } = data;
      io.to(userToSignal).emit("receiving-signal", {
        signal,
        callerId,
      });
    });

    socket.on("returning-signal", (data) => {
      const { signal, callerId } = data;
      io.to(callerId).emit("receiving-returned-signal", {
        signal,
        id: socket.id,
      });
    });

    // Chat events — use authenticated userId from socket, not client payload
    socket.on("send-message", async (data: any) => {
      try {
        const { roomCode, userAvatar, content } = data;
        let userName = data.userName;
        const socketUserId = (socket as Socket & { userId?: string }).userId;
        const userId = socketUserId ?? data.userId ?? socket.id;

        logger.info(`💬 [Socket] send-message request from ${userName} (socketUserId: ${socketUserId}) in room ${roomCode}`);

        // Defensive SOURCE OF TRUTH: If we have a socketUserId, ALWAYS fetch the real name from the DB
        if (socketUserId) {
          try {
            const userObj = await User.findById(socketUserId);
            if (userObj?.name && userObj.name !== "User") {
              if (userName !== userObj.name) {
                logger.info(`🔄 [Socket] Overriding client message name "${userName}" with DB name "${userObj.name}"`);
                userName = userObj.name;
              }
            }
          } catch (err) {
            logger.error(`❌ [Socket] Error fetching user for chat name source-of-truth:`, err);
          }
        }

        if (!userName || userName === "User") userName = "User";

        // Create or update chat document
        let chat = await Chat.findOne({ roomId: roomCode });
        if (!chat) {
          chat = new Chat({ roomId: roomCode, messages: [] });
        }

        const message = {
          userId,
          userName,
          userAvatar,
          content: content.trim(),
          timestamp: new Date(),
          isSystemMessage: false,
        };

        chat.messages.push(message);
        const savedChat = await chat.save();
        const savedMessage = savedChat.messages[savedChat.messages.length - 1];

        // Broadcast message to all users in room
        io.to(roomCode).emit("new-message", savedMessage);

        logger.info(`💬 Message from ${userName} in room ${roomCode}`);
      } catch (error) {
        logger.error("Send message error:", error);
        socket.emit("error", { message: "Failed to send message" });
      }
    });

    socket.on("system-message", async (data: any) => {
      try {
        const { roomCode, content } = data;

        let chat = await Chat.findOne({ roomId: roomCode });
        if (!chat) {
          chat = new Chat({ roomId: roomCode, messages: [] });
        }

        const message = {
          userId: "system",
          userName: "System",
          content,
          timestamp: new Date(),
          isSystemMessage: true,
        };

        chat.messages.push(message);
        const savedChat = await chat.save();
        const savedMessage = savedChat.messages[savedChat.messages.length - 1];

        // Broadcast system message to all users in room
        io.to(roomCode).emit("new-message", savedMessage);

        logger.info(`📢 System message in room ${roomCode}: ${content}`);
      } catch (error) {
        logger.error("System message error:", error);
      }
    });

    socket.on("typing", (data: any) => {
      const { roomCode, userName } = data;
      socket.to(roomCode).emit("user-typing", { userName });
    });

    socket.on("stop-typing", (data: any) => {
      const { roomCode, userName } = data;
      socket.to(roomCode).emit("user-stop-typing", { userName });
    });

    // Message reaction
    socket.on("add-reaction", async (data: { roomCode: string; messageId: string; emoji: string }) => {
      try {
        const { roomCode, messageId, emoji } = data;
        const userId = (socket as Socket & { userId?: string }).userId ?? socket.id;
        const chat = await Chat.findOne({ roomId: roomCode });
        if (!chat) return;

        const msg = chat.messages.id(messageId);
        if (!msg) return;

        if (!msg.reactions) msg.reactions = [];
        let reaction = msg.reactions.find((r: { emoji: string }) => r.emoji === emoji);
        if (!reaction) {
          reaction = { emoji, userIds: [] };
          msg.reactions.push(reaction);
        }
        if (!reaction.userIds.includes(userId)) {
          reaction.userIds.push(userId);
        }
        await chat.save();
        io.to(roomCode).emit("reaction-added", { messageId, emoji, userId });
      } catch (error) {
        logger.error("Add reaction error:", error);
      }
    });

    socket.on("remove-reaction", async (data: { roomCode: string; messageId: string; emoji: string }) => {
      try {
        const { roomCode, messageId, emoji } = data;
        const userId = (socket as Socket & { userId?: string }).userId ?? socket.id;
        const chat = await Chat.findOne({ roomId: roomCode });
        if (!chat) return;

        const msg = chat.messages.id(messageId);
        if (!msg) return;

        if (!msg.reactions) return;
        const reaction = msg.reactions.find((r: { emoji: string }) => r.emoji === emoji);
        if (reaction) {
          reaction.userIds = reaction.userIds.filter((id: string) => id !== userId);
          if (reaction.userIds.length === 0) {
            msg.reactions = msg.reactions.filter((r: { emoji: string }) => r.emoji !== emoji);
          }
          await chat.save();
          io.to(roomCode).emit("reaction-removed", { messageId, emoji, userId });
        }
      } catch (error) {
        logger.error("Remove reaction error:", error);
      }
    });

    // Raise hand
    socket.on("raise-hand", (data: { roomCode: string }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const room = rooms.get(roomCode);
      if (!room || !room.participants.has(socket.id)) return;
      room.raisedHands.add(socket.id);
      const participant = room.participants.get(socket.id);
      console.log(`✋ [Server] Hand raised by ${participant?.name} (sid: ${socket.id}) in room ${roomCode}. Total: ${room.raisedHands.size}`);
      io.to(roomCode).emit("hand-raised", { socketId: socket.id, userName: participant?.name });
    });

    socket.on("lower-hand", (data: { roomCode: string }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const room = rooms.get(roomCode);
      if (!room) return;
      room.raisedHands.delete(socket.id);
      console.log(`👇 [Server] Hand lowered by sid: ${socket.id} in room ${roomCode}. Remaining: ${room.raisedHands.size}`);
      io.to(roomCode).emit("hand-lowered", { socketId: socket.id });
    });

    // Owner controls: lock / unlock room
    socket.on("lock-room", (data: { roomCode: string }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const room = rooms.get(roomCode);
      const userId = (socket as any).userId ?? socket.id;
      const userEmail = (socket as any).email;
      const isOwner = room?.ownerId === userId;
      if (!room || (!isOwner && !isAdmin(userEmail))) return;
      room.isLocked = true;
      io.to(roomCode).emit("room-locked", { isLocked: true });
    });

    socket.on("unlock-room", (data: { roomCode: string }) => {
      const { roomCode } = data;
      const room = rooms.get(roomCode);
      const userId = (socket as any).userId ?? socket.id;
      const userEmail = (socket as any).email;
      const isOwner = room?.ownerId === userId;
      if (!room || (!isOwner && !isAdmin(userEmail))) return;
      room.isLocked = false;
      io.to(roomCode).emit("room-locked", { isLocked: false });
      logger.info(`🔓 Room unlocked: ${roomCode}`);
      // Admit all waiting users (copy entries before iterating)
      const toAdmit = Array.from(room.waitlist.entries());
      for (const [waitSocketId, info] of toAdmit) {
        const waitSocket = io.sockets.sockets.get(waitSocketId);
        if (waitSocket) {
          waitSocket.join(roomCode);
          room.waitlist.delete(waitSocketId);
          room.participants.set(waitSocketId, info);
          waitSocket.emit("admitted", { roomCode });
          waitSocket.emit("room-users", Array.from(room.participants.values()));
          waitSocket.emit("room-state", {
            hostSocketId: room.hostSocketId,
            raisedHands: Array.from(room.raisedHands),
            isLocked: room.isLocked,
            isPrivate: room.isPrivate,
          });
          io.to(roomCode).emit("user-joined", {
            socketId: waitSocketId,
            userId: info.userId,
            name: info.name,
            participants: Array.from(room.participants.values()),
            hostSocketId: room.hostSocketId,
            raisedHands: Array.from(room.raisedHands),
            isLocked: room.isLocked,
            isPrivate: room.isPrivate,
          });
        }
      }
      io.to(roomCode).emit("waitlist-updated", { count: 0, waitlist: [] });
    });

    socket.on("toggle-privacy", async (data: { roomCode: string; isPrivate: boolean }) => {
      const { roomCode, isPrivate } = data;
      const room = rooms.get(roomCode || "");
      const userId = (socket as any).userId ?? socket.id;
      const userEmail = (socket as any).email;
      const isOwner = room?.ownerId === userId;
      if (!room || (!isOwner && !isAdmin(userEmail))) return;

      room.isPrivate = isPrivate;
      try {
        await Room.findOneAndUpdate({ roomCode }, { isPrivate });
        io.to(roomCode).emit("privacy-updated", { isPrivate });
        logger.info(`🔒 Privacy updated for ${roomCode}: ${isPrivate}`);
      } catch (err) {
        logger.error(`❌ Error updating room privacy in DB:`, err);
      }
    });

    socket.on("room-reaction", (data: { roomCode: string; emoji: string }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const emoji = data.emoji;
      const room = rooms.get(roomCode);
      const senderName = room?.participants.get(socket.id)?.name ?? "Someone";
      // Broadcast to all OTHER participants including sender name
      io.to(roomCode).emit("room-reaction", { socketId: socket.id, emoji, name: senderName });
    });

    // Host: admit a specific waiting user
    socket.on("admit-participant", (data: { roomCode: string; socketId: string }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const targetSocketId = data.socketId;
      const room = rooms.get(roomCode);
      const userEmail = (socket as any).email;
      if (!room || (room.hostSocketId !== socket.id && !isAdmin(userEmail))) return;
      const info = room.waitlist.get(targetSocketId);
      if (!info) return;
      const targetSocket = io.sockets.sockets.get(targetSocketId);
      if (!targetSocket) return;
      room.waitlist.delete(targetSocketId);
      room.participants.set(targetSocketId, info);
      targetSocket.join(roomCode);
      targetSocket.emit("admitted", { roomCode });
      targetSocket.emit("room-users", Array.from(room.participants.values()));
      targetSocket.emit("room-state", {
        hostSocketId: room.hostSocketId,
        raisedHands: Array.from(room.raisedHands),
        isLocked: room.isLocked,
        isPrivate: room.isPrivate,
      });
      io.to(roomCode).emit("user-joined", {
        socketId: targetSocketId,
        userId: info.userId,
        name: info.name,
        participants: Array.from(room.participants.values()),
        hostSocketId: room.hostSocketId,
        raisedHands: Array.from(room.raisedHands),
        isLocked: room.isLocked,
        isPrivate: room.isPrivate,
      });
      const waitlistArr = Array.from(room.waitlist.entries()).map(([sid, p]) => ({ socketId: sid, name: p.name, userId: p.userId }));
      io.to(roomCode).emit("waitlist-updated", { count: room.waitlist.size, waitlist: waitlistArr });
    });



    socket.on("mute-participant", (data: { roomCode: string; targetSocketId: string }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const targetSocketId = data.targetSocketId;
      const room = rooms.get(roomCode);
      const userEmail = (socket as any).email;
      if (!room || (room.hostSocketId !== socket.id && !isAdmin(userEmail))) return;

      const target = room.participants.get(targetSocketId);
      if (target) {
        target.isMuted = true;
        io.to(roomCode).emit("user-muted", { socketId: targetSocketId });
      }
      io.to(targetSocketId).emit("muted-by-host", {});
    });

    socket.on("lower-participant-hand", (data: { roomCode: string; targetSocketId: string }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const targetSocketId = data.targetSocketId;
      const room = rooms.get(roomCode);
      const userEmail = (socket as any).email;
      if (!room || (room.hostSocketId !== socket.id && !isAdmin(userEmail))) return;

      room.raisedHands.delete(targetSocketId);
      console.log(`👇 [Server] Host ${socket.id} lowered hand for ${targetSocketId} in room ${roomCode}`);
      io.to(roomCode).emit("hand-lowered", { socketId: targetSocketId });
    });

    socket.on("toggle-mute", (data: { roomCode: string; isMuted: boolean }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const isMuted = data.isMuted;
      const room = rooms.get(roomCode);
      if (!room) return;

      const participant = room.participants.get(socket.id);
      if (participant) {
        participant.isMuted = isMuted;
        if (isMuted) {
          io.to(roomCode).emit("user-muted", { socketId: socket.id });
        } else {
          io.to(roomCode).emit("user-unmuted", { socketId: socket.id });
        }
      }
    });

    // Host: remove participant
    socket.on("remove-participant", (data: { roomCode: string; targetSocketId: string }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const targetSocketId = data.targetSocketId;
      const room = rooms.get(roomCode);
      const userEmail = (socket as any).email;
      if (!room || (room.hostSocketId !== socket.id && !isAdmin(userEmail))) return;
      if (targetSocketId === socket.id) return; // Prevent self-elimination
      io.to(targetSocketId).emit("removed-by-host", { roomCode });
    });

    // ── Password verification (before join) ──
    socket.on("verify-room-password", (data: { roomCode: string; password: string }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const room = rooms.get(roomCode);
      if (!room?.password) { socket.emit("password-result", { ok: true }); return; }
      socket.emit("password-result", { ok: room.password === data.password });
    });

    // ── Spectator mode ──
    socket.on("set-spectator", (data: { roomCode: string; isSpectator: boolean }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const room = rooms.get(roomCode);
      if (!room) return;
      const p = room.participants.get(socket.id);
      if (!p) return;
      p.isSpectator = data.isSpectator;
      if (data.isSpectator) room.spectators.add(socket.id);
      else room.spectators.delete(socket.id);
      io.to(roomCode).emit("spectator-updated", { socketId: socket.id, isSpectator: data.isSpectator });
    });

    // ── Speaking time tracking ──
    socket.on("update-speaking-time", (data: { roomCode: string; userId: string; addSeconds: number }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const room = rooms.get(roomCode);
      if (!room) return;
      const cur = room.speakingSeconds.get(data.userId) || 0;
      room.speakingSeconds.set(data.userId, cur + data.addSeconds);
      // Broadcast updated leaderboard to room
      const leaderboard = Array.from(room.speakingSeconds.entries())
        .map(([uid, secs]) => {
          const p = Array.from(room.participants.values()).find(x => x.userId === uid);
          return { userId: uid, name: p?.name ?? uid, seconds: secs };
        })
        .sort((a, b) => b.seconds - a.seconds);
      io.to(roomCode).emit("speaking-stats", { leaderboard });
    });

    // ── Polls ──
    const POLL_DURATION_MS = 10_000; // 10 seconds

    socket.on("create-poll", (data: { roomCode: string; question: string; options: string[] }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const room = rooms.get(roomCode);
      if (!room || room.hostSocketId !== socket.id) return;
      const pollId = `poll-${Date.now()}`;
      const poll: Poll = {
        id: pollId,
        question: data.question,
        options: data.options.map(text => ({ text, votes: new Set() })),
        isOpen: true,
        createdBy: socket.id,
      };
      room.polls.set(pollId, poll);

      // Broadcast poll-created with duration so frontend can show countdown
      io.to(roomCode).emit("poll-created", {
        id: pollId,
        question: poll.question,
        options: poll.options.map(o => ({ text: o.text, count: 0 })),
        durationSeconds: POLL_DURATION_MS / 1000,
      });

      // Per-second countdown ticks
      let remaining = POLL_DURATION_MS / 1000;
      const ticker = setInterval(() => {
        remaining -= 1;
        if (remaining > 0) {
          io.to(roomCode).emit("poll-countdown", { pollId, remaining });
        } else {
          clearInterval(ticker);
        }
      }, 1000);

      // Auto-close after POLL_DURATION_MS
      setTimeout(() => {
        clearInterval(ticker);
        if (!poll.isOpen) return; // already manually closed
        poll.isOpen = false;
        io.to(roomCode).emit("poll-closed", {
          id: poll.id,
          question: poll.question,
          options: poll.options.map(o => ({ text: o.text, count: o.votes.size })),
          autoClose: true,
        });
      }, POLL_DURATION_MS);
    });

    socket.on("vote-poll", (data: { roomCode: string; pollId: string; optionIndex: number }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const room = rooms.get(roomCode);
      if (!room) return;
      const poll = room.polls.get(data.pollId);
      if (!poll || !poll.isOpen) return;
      // Remove any existing vote by this socket first
      poll.options.forEach(o => o.votes.delete(socket.id));
      poll.options[data.optionIndex]?.votes.add(socket.id);
      io.to(roomCode).emit("poll-updated", {
        id: poll.id,
        question: poll.question,
        options: poll.options.map(o => ({ text: o.text, count: o.votes.size })),
      });
    });

    socket.on("close-poll", (data: { roomCode: string; pollId: string }) => {
      const roomCode = data.roomCode?.toUpperCase();
      const room = rooms.get(roomCode);
      if (!room || room.hostSocketId !== socket.id) return;
      const poll = room.polls.get(data.pollId);
      if (!poll) return;
      poll.isOpen = false;
      io.to(roomCode).emit("poll-closed", {
        id: poll.id,
        question: poll.question,
        options: poll.options.map(o => ({ text: o.text, count: o.votes.size })),
      });
    });

    // Handle disconnect
    socket.on("disconnect", async () => {
      logger.info(`❌ Client disconnected: ${socket.id}`);

      for (const [roomCode, room] of rooms) {
        if (room.participants.has(socket.id)) {
          room.participants.delete(socket.id);
          room.raisedHands.delete(socket.id);
          if (room.hostSocketId === socket.id && room.participants.size > 0) {
            room.hostSocketId = room.participants.keys().next().value ?? null;
          } else if (room.participants.size === 0) {
            room.hostSocketId = null;
          }
          io.to(roomCode).emit("user-left", {
            socketId: socket.id,
            participants: Array.from(room.participants.values()),
            hostSocketId: room.hostSocketId,
            raisedHands: Array.from(room.raisedHands),
          });
          if (room.participants.size === 0) {
            room.isActive = false;
            room.isLocked = false;
            const dbRoom = await Room.findOne({ roomCode });
            if (dbRoom) {
              dbRoom.isActive = false;
              await dbRoom.save();
            }
            rooms.delete(roomCode);
            logger.info(`🧹 Room ${roomCode} pruned on disconnect (empty)`);
          }
        }
        room.waitlist.delete(socket.id);
      }
    });
  });
}
