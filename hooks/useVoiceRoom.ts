"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RoomManager, RoomState } from "@/lib/roomManager";
import { User } from "@/lib/userManager";
import { AudioAnalyser } from "@/lib/audioAnalysis";
import { socket, updateSocketAuthToken } from "@/lib/socket";
import { RecordManager } from "@/lib/recordManager";

export function useVoiceRoom(roomId: string) {
  const router = useRouter();
  const [isMuted, setIsMuted] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [roomState, setRoomState] = useState<RoomState>({
    hostSocketId: null,
    isLocked: false,
    isPrivate: false,
    isWaitingForAdmission: false,
    waitlist: [],
    ownerId: null,
    isAdmin: false,
    lastReaction: undefined,
  });
  const [userName, setUserName] = useState<string>("User");
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const roomManagerRef = useRef<RoomManager | null>(null);
  const recordManagerRef = useRef<RecordManager | null>(null);
  const speakingCheckInterval = useRef<NodeJS.Timeout | null>(null);

  const muteStateRef = useRef(false);

  const toggleMute = useCallback(() => {
    const manager = roomManagerRef.current;
    if (!manager) return;

    const newMutedState = !muteStateRef.current;
    muteStateRef.current = newMutedState;

    // Mute all audio tracks if stream is available
    const localStream = manager.getLocalStream();
    if (localStream) {
      const tracks = localStream.getAudioTracks();
      tracks.forEach(t => {
        t.enabled = !newMutedState;
        console.log(`🎤 [Mute] Local track ${t.id} set to:`, t.enabled ? "ENABLED" : "DISABLED");
      });
    }

    setIsMuted(newMutedState);
    manager.toggleMute(newMutedState);
    console.log("🎙️ [Mute] Toggled to:", newMutedState ? "MUTED" : "UNMUTED");
  }, []);

  const updateSpeakingStatus = useCallback(() => {
    if (roomManagerRef.current) {
      const updatedUsers = roomManagerRef.current.updateSpeakingStatus();
      setUsers([...updatedUsers]);
    }
  }, []);

  const handleAnalyserCreated = useCallback((peerId: string, analyser: AudioAnalyser) => {
    roomManagerRef.current?.attachAnalyserToPeer(peerId, analyser);
  }, []);

  const startRecording = useCallback(async () => {
    const manager = roomManagerRef.current;
    if (!manager || !recordManagerRef.current) return;

    const localStream = manager.getLocalStream();
    if (!localStream) {
      console.error("No local stream to record");
      return;
    }

    const peers = manager.getPeers();
    // In many browsers, getRemoteStreams() is being replaced by getReceivers()
    const remoteStreams = peers
      .map(p => {
        // Fallback for different browser implementations
        if ((p.peer as any).getRemoteStreams) {
          return (p.peer as any).getRemoteStreams()[0];
        }
        const stream = new MediaStream();
        p.peer.getReceivers().forEach(receiver => {
          if (receiver.track) stream.addTrack(receiver.track);
        });
        return stream;
      })
      .filter(stream => stream && stream.getAudioTracks().length > 0);

    recordManagerRef.current.startRecording(localStream, remoteStreams);
    setIsRecording(true);
  }, []);

  const stopRecording = useCallback(async () => {
    if (!recordManagerRef.current) return;

    const blob = await recordManagerRef.current.stopRecording();
    setIsRecording(false);

    if (blob) {
      console.log("💾 Recording captured, uploading...");
      const formData = new FormData();
      formData.append("audio", blob, `${roomId}.webm`);

      try {
        const token = localStorage.getItem("authToken");
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/rooms/${roomId}/recording`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: formData
        });

        if (res.ok) {
          const data = await res.json();
          console.log("✅ Recording uploaded:", data.recordingUrl);
        } else {
          console.error("❌ Upload failed:", res.statusText);
        }
      } catch (err) {
        console.error("❌ Upload error:", err);
      }
    }
  }, [roomId]);

  const handleUsersUpdate = useCallback((updatedUsers: User[]) => {
    console.log("👥 [Hook] users update:", updatedUsers.length, "users");
    const self = updatedUsers.find(u => u.isSelf);
    console.log(`👤 [Hook] Self found: ${!!self} | Self ID: ${self?.id} | Hand Raised: ${self?.handRaised}`);
    setUsers([...updatedUsers]);
  }, []);

  const handleRoomStateUpdate = useCallback((newState: Partial<RoomState>) => {
    setRoomState(prev => ({ ...prev, ...newState }));
  }, []);

  useEffect(() => {
    if (!roomId) return;
    const fetchAndJoin = async () => {
      let currentUsername = "User";

      // Try to get from storage first as a quick fallback, ignore "User"
      const storedName = (typeof window !== "undefined" ? localStorage.getItem("userName") : null) || sessionStorage.getItem("username");
      if (storedName && storedName !== "User") {
        currentUsername = storedName;
      }

      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      const userId = typeof window !== "undefined" ? localStorage.getItem("userId") : null;

      console.log(`🕒 [Hook] fetchAndJoin starting for room: ${roomId}. Initial stored name: ${currentUsername}`);

      if (token) {
        updateSocketAuthToken(token);

        // ALWAYS try to fetch fresh identity if we have a token, to be sure
        try {
          console.log("🔍 [Hook] Fetching user identity from /auth/me...");
          const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (res.ok) {
            const data = await res.json();
            console.log("👤 [Hook] Received identity from /auth/me:", data);
            if (data.name && data.name !== "User") {
              currentUsername = data.name;
              localStorage.setItem("userName", data.name);
              sessionStorage.setItem("username", data.name);
              setUserName(data.name); // Update reactive state immediately
            }
            if (data.email) {
              setUserEmail(data.email);
              localStorage.setItem("userEmail", data.email);
            }
            setRoomState(prev => ({ ...prev, isAdmin: data.isAdmin === true }));
          } else {
            console.warn(`⚠️ [Hook] /auth/me returned status ${res.status}`);
          }
        } catch (e) {
          console.error("❌ [Hook] Error fetching name from /auth/me:", e);
        }
      } else {
        console.log("ℹ️ [Hook] No token found in localStorage, using default/stored name.");
      }

      console.log(`✅ [Hook] Final username for joinRoom: ${currentUsername}`);
      setUserName(currentUsername);

      const savedEmail = localStorage.getItem("userEmail");
      if (savedEmail) setUserEmail(savedEmail);

      roomManagerRef.current = new RoomManager(
        handleUsersUpdate,
        handleAnalyserCreated,
        handleRoomStateUpdate
      );

      console.log(`🚀 [Hook] Calling roomManager.joinRoom with name: ${currentUsername}`);
      roomManagerRef.current.joinRoom(roomId, currentUsername, userId || undefined);

      // Init record manager here too
      recordManagerRef.current = new RecordManager();
    };

    fetchAndJoin();
    speakingCheckInterval.current = setInterval(updateSpeakingStatus, 100);
    return () => {
      if (speakingCheckInterval.current) clearInterval(speakingCheckInterval.current);
      roomManagerRef.current?.cleanup();
    };
  }, [roomId, router]);

  const [isNoiseSuppressed, setIsNoiseSuppressed] = useState(true);
  const [isSpectator, setIsSpectatorState] = useState(false);
  const speakingTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Speaking time tracking — emit to server every 5s when actively speaking
  useEffect(() => {
    speakingTimerRef.current = setInterval(() => {
      const manager = roomManagerRef.current;
      if (!manager || muteStateRef.current) return;
      const userId = localStorage.getItem("userId");
      if (!userId || !roomId) return;
      socket.emit("update-speaking-time", { roomCode: roomId, userId, addSeconds: 5 });
    }, 5000);
    return () => { if (speakingTimerRef.current) clearInterval(speakingTimerRef.current); };
  }, [roomId]);

  const toggleNoiseSuppression = useCallback(async () => {
    const manager = roomManagerRef.current;
    if (!manager) return;
    const stream = manager.getLocalStream();
    if (!stream) return;
    const next = !isNoiseSuppressed;
    setIsNoiseSuppressed(next);
    // Apply constraint to each audio track
    for (const track of stream.getAudioTracks()) {
      try {
        await track.applyConstraints({ noiseSuppression: next, echoCancellation: next });
      } catch { /* some browsers don't support */ }
    }
  }, [isNoiseSuppressed]);

  const setSpectatorMode = useCallback((spectator: boolean) => {
    setIsSpectatorState(spectator);
    socket.emit("set-spectator", { roomCode: roomId, isSpectator: spectator });
    // Mute mic if becoming spectator
    const manager = roomManagerRef.current;
    if (spectator && manager) {
      const stream = manager.getLocalStream();
      stream?.getAudioTracks().forEach(t => { t.enabled = false; });
      setIsMuted(true);
      muteStateRef.current = true;
    }
  }, [roomId]);

  const selfUser = users.find((u) => u.isSelf);
  const isHost = roomState.hostSocketId === socket.id;
  const isLocked = roomState.isLocked;
  const isPrivate = roomState.isPrivate;
  const isWaitingForAdmission = roomState.isWaitingForAdmission ?? false;
  const waitlist = roomState.waitlist ?? [];

  return {
    isMuted,
    toggleMute,
    users,
    handRaised: selfUser?.handRaised ?? false,
    raiseHand: () => roomManagerRef.current?.raiseHand(),
    lowerHand: () => roomManagerRef.current?.lowerHand(),
    isHost,
    ownerId: roomState.ownerId,
    isAdmin: roomState.isAdmin,
    isLocked,
    isPrivate,
    isWaitingForAdmission,
    lockRoom: () => roomManagerRef.current?.lockRoom(),
    unlockRoom: () => roomManagerRef.current?.unlockRoom(),
    togglePrivacy: (isPriv: boolean) => roomManagerRef.current?.togglePrivacy(isPriv),
    muteParticipant: (id: string) => roomManagerRef.current?.muteParticipant(id),
    removeParticipant: (id: string) => roomManagerRef.current?.removeParticipant(id),
    waitlist,
    admitParticipant: (socketId: string) => roomManagerRef.current?.admitParticipant(socketId),
    sendRoomReaction: (emoji: string) => roomManagerRef.current?.sendRoomReaction(emoji),
    userName,
    userEmail,
    isRecording,
    startRecording,
    stopRecording,
    lastReaction: roomState.lastReaction,
    lowerParticipantHand: (id: string) => roomManagerRef.current?.lowerParticipantHand(id),
    localAnalyser: roomManagerRef.current?.getLocalAnalyser(),
    activeSpeakerAnalyser: roomManagerRef.current?.getActiveSpeakerAnalyser(),
    // New features
    isNoiseSuppressed,
    toggleNoiseSuppression,
    isSpectator,
    setSpectatorMode,
  };
}
