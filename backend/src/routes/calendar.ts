import { Router, Response } from "express";
import { google } from "googleapis";
import { Room } from "../models/Room.js";
import { Invite } from "../models/Invite.js";
import { AuthRequest, verifyJWT } from "../middleware/auth.js";
import { generateInviteToken } from "../utils/generators.js";
import { User } from "../models/User.js";
import { MeetingRequest } from "../models/MeetingRequest.js";
import logger from "../utils/logger.js";
import { config } from "../config/env.js";

const router = Router();

// Get OAuth2 client
function getOAuth2Client(accessToken: string) {
  const oauth2Client = new google.auth.OAuth2(
    config.oauth.google.clientId,
    config.oauth.google.clientSecret,
    config.oauth.google.callbackUrl
  );

  oauth2Client.setCredentials({ access_token: accessToken });
  return oauth2Client;
}

// Get user's calendar events
router.get("/events", verifyJWT, async (req: AuthRequest, res: Response) => {
  try {
    const { accessToken } = req.body;

    if (!accessToken) {
      res.status(400).json({ error: "Google access token required" });
      return;
    }

    const oauth2Client = getOAuth2Client(accessToken);
    const calendar = google.calendar({ version: "v3", auth: oauth2Client });

    const response = await calendar.events.list({
      calendarId: "primary",
      timeMin: new Date().toISOString(),
      maxResults: 10,
      singleEvents: true,
      orderBy: "startTime",
    });

    res.json(response.data.items || []);
  } catch (error) {
    logger.error("Get calendar events error:", error);
    res.status(500).json({ error: "Failed to fetch calendar events" });
  }
});

// Create a voice room event on Google Calendar
router.post("/create-event", verifyJWT, async (req: AuthRequest, res: Response) => {
  try {
    const { roomId, roomName, startTime, endTime, guestEmails } = req.body;

    // Fetch user from DB to get Google tokens
    const user = await User.findById(req.userId);
    if (!user || !user.googleAccessToken) {
      res.status(401).json({ error: "Google account not linked or tokens missing. Please re-login with Google." });
      return;
    }

    // Get OAuth2 client
    const oauth2Client = getOAuth2Client(user.googleAccessToken);

    // Refresh token if we have a refresh token
    if (user.googleRefreshToken) {
      oauth2Client.setCredentials({
        access_token: user.googleAccessToken,
        refresh_token: user.googleRefreshToken
      });
    }

    const calendar = google.calendar({ version: "v3", auth: oauth2Client });

    // Get room details if roomId is provided
    let room = null;
    if (roomId && roomId !== "placeholder" && roomId.length === 24) {
      room = await Room.findById(roomId);
    }

    const roomLink = room ? `${config.frontendUrl}/join/${room.roomCode}` : "";
    const description = room
      ? `Join voice room: ${roomLink}\n\nRoom Code: ${room.roomCode}`
      : `General Meeting scheduled via VoiceRoom dashboard.`;

    const attendees = (guestEmails || []).map((email: string) => ({ email }));
    // Always invite the user as requested
    if (!attendees.some((a: any) => a.email === "sharmagagan102@gmail.com")) {
      attendees.push({ email: "sharmagagan102@gmail.com" });
    }

    const event = {
      summary: roomName || (room ? room.name : "Meeting Request"),
      description,
      start: {
        dateTime: new Date(startTime).toISOString(),
        timeZone: "UTC",
      },
      end: {
        dateTime: new Date(endTime).toISOString(),
        timeZone: "UTC",
      },
      attendees,
      conferenceData: {
        createRequest: {
          requestId: Math.random().toString(36).substring(7),
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      },
    };

    let response;
    try {
      response = await calendar.events.insert({
        calendarId: "primary",
        requestBody: event as any,
        conferenceDataVersion: 1,
      });
    } catch (apiError: any) {
      // If unauthorized, try to refresh token once
      if (apiError.code === 401 && user.googleRefreshToken) {
        logger.info(`🔄 Token expired for ${user.email}, attempting refresh...`);
        const { credentials } = await oauth2Client.refreshAccessToken();
        user.googleAccessToken = credentials.access_token || user.googleAccessToken;
        if (credentials.refresh_token) user.googleRefreshToken = credentials.refresh_token;
        await user.save();

        oauth2Client.setCredentials(credentials);
        response = await calendar.events.insert({
          calendarId: "primary",
          requestBody: event as any,
          conferenceDataVersion: 1,
        });
      } else {
        throw apiError;
      }
    }

    // Save event ID in room if associated
    if (room) {
      room.calendarEventId = (response.data as any).id || undefined;
      room.scheduledTime = new Date(startTime);
      await room.save();
    }

    res.json({
      eventId: (response.data as any).id,
      eventLink: (response.data as any).htmlLink,
      meetLink: (response.data as any).conferenceData?.entryPoints?.[0]?.uri,
    });
  } catch (error) {
    logger.error("Create calendar event error:", error);
    res.status(500).json({ error: "Failed to create calendar event. Please ensure you logged in with Google." });
  }
});

// Send voice room invites
router.post("/send-invites", verifyJWT, async (req: AuthRequest, res: Response) => {
  try {
    const { roomId, guestEmails } = req.body;

    if (!roomId || !guestEmails || guestEmails.length === 0) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const room = await Room.findById(roomId);
    if (!room) {
      res.status(404).json({ error: "Room not found" });
      return;
    }

    // Create invites
    const invites = await Promise.all(
      guestEmails.map((email: string) =>
        Invite.create({
          room: roomId,
          inviter: req.userId,
          inviteeEmail: email,
          token: generateInviteToken(),
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        })
      )
    );

    // TODO: Send emails with invite links
    // For now, just return the invite data

    res.json({
      message: "Invites created successfully",
      invites: invites.map((invite) => ({
        email: invite.inviteeEmail,
        inviteLink: `${config.frontendUrl}/invite/${invite.token}`,
      })),
    });
  } catch (error) {
    logger.error("Send invites error:", error);
    res.status(500).json({ error: "Failed to send invites" });
  }
});

// Accept invite
router.post("/accept-invite/:token", verifyJWT, async (req: AuthRequest, res: Response) => {
  try {
    const { token } = req.params;

    const invite = await Invite.findOne({ token });
    if (!invite) {
      res.status(404).json({ error: "Invite not found or expired" });
      return;
    }

    if (invite.expiresAt < new Date()) {
      res.status(400).json({ error: "Invite expired" });
      return;
    }

    invite.status = "accepted";
    invite.inviteeId = req.userId as any;
    await invite.save();

    // Add user to room participants
    const room = await Room.findById(invite.room);
    if (room && req.userId && !room.participants.includes(req.userId as any)) {
      room.participants.push(req.userId as any);
      await room.save();
    }

    res.json({ message: "Invite accepted", room });
  } catch (error) {
    logger.error("Accept invite error:", error);
    res.status(500).json({ error: "Failed to create calendar event. Please ensure you logged in with Google." });
  }
});

// New endpoint for Meeting Requests
router.post("/request", async (req: AuthRequest, res: Response) => {
  try {
    const { email, date, slot, title } = req.body;

    if (!email || !date || !slot || !title) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }

    const meetingRequest = new MeetingRequest({
      email,
      date: new Date(date),
      slot,
      title,
      status: 'pending'
    });

    await meetingRequest.save();

    res.json({
      message: "Your request has been added and we will send you an invite link shortly. Thanks for your interest!"
    });
  } catch (error) {
    logger.error("Meeting request error:", error);
    res.status(500).json({ error: "Failed to save meeting request" });
  }
});

export const calendarRoutes = router;
