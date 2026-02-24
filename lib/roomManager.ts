import { socket } from "./socket";
import { createPeer, addPeer, PeerConnection } from "./peerManager";
import { UserManager, User } from "./userManager";
import { AudioAnalyser, isUserSpeaking } from "./audioAnalysis";

export interface WaitlistEntry {
  socketId: string;
  name: string;
  userId: string;
}

export interface RoomState {
  hostSocketId: string | null;
  isLocked: boolean;
  isPrivate: boolean;
  isWaitingForAdmission?: boolean;
  waitlist?: WaitlistEntry[];
  ownerId?: string | null;
  isAdmin?: boolean;
  lastReaction?: { id: number; emoji: string; socketId: string };
}

export class RoomManager {
  private userManager: UserManager;
  private localStream: MediaStream | null = null;
  private onUsersUpdate?: (users: User[]) => void;
  private onRoomStateUpdate?: (state: RoomState) => void;
  private onAnalyserCreated?: (peerId: string, analyser: AudioAnalyser) => void;
  private raisedHands = new Set<string>();
  private hostSocketId: string | null = null;
  private isLocked = false;
  private isPrivate = false;
  private isWaitingForAdmission = false;
  private waitlist: WaitlistEntry[] = [];
  private roomCode = "";
  private ownerId: string | null = null;
  private currentUserName = "User";
  private currentUserId = "";
  private initialized = false; // tracks if we've processed room-users at least once
  private localAnalyser: AudioAnalyser | null = null;
  private localSpeakingStartTime: number | null = null;

  constructor(
    onUsersUpdate?: (users: User[]) => void,
    onAnalyserCreated?: (peerId: string, analyser: AudioAnalyser) => void,
    onRoomStateUpdate?: (state: RoomState) => void
  ) {
    this.userManager = new UserManager();
    this.onUsersUpdate = onUsersUpdate;
    this.onAnalyserCreated = onAnalyserCreated;
    this.onRoomStateUpdate = onRoomStateUpdate;
    this.setupSocketListeners();
  }

  private mergeUsersWithState(users: User[]): User[] {
    console.log(`🛠️ [RoomManager] Merging users with raisedHands. Set size: ${this.raisedHands.size}`, Array.from(this.raisedHands));
    return users.map((u) => {
      const isRaised = this.raisedHands.has(u.id);
      if (isRaised) console.log(`✋ [RoomManager] User ${u.name} (id: ${u.id}) has hand raised.`);
      return {
        ...u,
        handRaised: isRaised,
      };
    });
  }

  private notifyUsersUpdate() {
    const users = this.mergeUsersWithState(this.userManager.getUsers());
    const raisedCount = this.raisedHands.size;
    console.log(`📢 [RoomManager] notifyUsersUpdate: users= ${users.length}, raisedHands= ${Array.from(this.raisedHands)}`);

    this.onUsersUpdate?.(users);
    this.onRoomStateUpdate?.({
      hostSocketId: this.hostSocketId,
      isLocked: this.isLocked,
      isPrivate: this.isPrivate,
      isWaitingForAdmission: this.isWaitingForAdmission,
      waitlist: this.waitlist,
      ownerId: this.ownerId,
    });
  }

  // ─── Named socket handlers (so we can remove them precisely in cleanup) ───

  private onConnect = () => {
    const sid = socket.id;
    console.log("🔌 [RoomManager] Socket (re)connected with ID:", sid);
    if (sid) {
      this.userManager.setSelfSocketId(sid);

      // CRITICAL: Re-join the room on reconnection to ensure backend/others see us
      // and to re-subscribe to room-specific socket events (chat, state, etc.)
      if (this.roomCode) {
        console.log("🔄 [RoomManager] Re-joining room on reconnect:", this.roomCode);
        socket.emit("join-room", {
          roomCode: this.roomCode,
          roomId: this.roomCode,
          name: this.currentUserName,
          userId: this.currentUserId,
        });
      }
    }
    this.notifyUsersUpdate();
  };

  private onConnectError = (error: Error) => {
    console.error("❌ [RoomManager] Socket connection error:", error.message);
  };

  private onRoomUsers = (participants: any[]) => {
    const sid = socket.id;
    console.log("👥 [RoomManager] room-users received. Total:", participants.length, "| Self:", sid);

    if (!sid) {
      console.warn("⚠️ [RoomManager] room-users arrived before socket.id — will retry on connect.");
      return;
    }

    const incomingUsers = participants
      .filter((p) => (p.socketId || p.id) !== sid)
      .map((p) => ({
        id: p.socketId || p.id,
        userId: p.userId,
        name: p.name,
        isMuted: p.isMuted,
      }));

    console.log("👥 [RoomManager] Other participants:", incomingUsers.map(u => u.name));

    this.userManager.initializeUsers(sid, this.currentUserName, incomingUsers);
    this.initialized = true;

    // Create WebRTC peers for existing users
    incomingUsers.forEach((user) => {
      if (this.localStream && socket.id) {
        const peer = createPeer(user.id, socket.id, this.localStream, this.onAnalyserCreated);
        this.userManager.addPeer({ peerId: user.id, peer });
      }
    });
    this.notifyUsersUpdate();
  };

  private onRoomState = (data: any) => {
    console.log("🏠 [RoomManager] Received room-state. Raised hands (server):", data.raisedHands);
    this.hostSocketId = data.hostSocketId;
    this.ownerId = data.ownerId ?? null;

    // Merge: if server says hand is down but we think it's up for SELF, we might be out of sync
    // but usually we should trust the server as source of truth.
    // However, during join/reconnect we want to be sure.
    this.raisedHands = new Set(data.raisedHands ?? []);
    console.log("🛠️ [RoomManager] updated this.raisedHands from state. Size:", this.raisedHands.size);
    this.isLocked = data.isLocked ?? false;
    this.notifyUsersUpdate();
  };

  private onUserJoined = (data: any) => {
    const sid = socket.id;
    // Ignore events for ourselves
    if (data.socketId === sid) {
      console.log("ℹ️ [RoomManager] user-joined: ignoring self.");
      return;
    }

    console.log("➕ [RoomManager] user-joined:", data.name, data.socketId);

    const user = { id: data.socketId, userId: data.userId, name: data.name, isMuted: data.isMuted };
    this.userManager.addUser(user);

    if (data.hostSocketId !== undefined) this.hostSocketId = data.hostSocketId ?? null;
    if (data.ownerId !== undefined) this.ownerId = data.ownerId ?? null;
    if (data.raisedHands) {
      console.log("🏠 [RoomManager] user-joined included raisedHands:", data.raisedHands);
      this.raisedHands = new Set(data.raisedHands);
    }
    if (data.isLocked !== undefined) this.isLocked = data.isLocked;

    console.log(`👤 [RoomManager] user-joined: ${data.name} (sid: ${data.socketId}). raisedHands size now: ${this.raisedHands.size}`);

    if (this.localStream && socket.id) {
      const peer = addPeer(data.socketId, socket.id, this.localStream, this.onAnalyserCreated);
      this.userManager.addPeer({ peerId: data.socketId, peer });
    }
    this.notifyUsersUpdate();
  };

  private onReceivingSignal = async (payload: { signal: RTCSessionDescriptionInit; callerId: string }) => {
    const peerObj = this.userManager.getPeers().find((p) => p.peerId === payload.callerId);
    if (!peerObj) return;
    if (payload.signal.type) {
      await peerObj.peer.setRemoteDescription(payload.signal);
      const answer = await peerObj.peer.createAnswer();
      await peerObj.peer.setLocalDescription(answer);
      socket.emit("returning-signal", { signal: answer, callerId: payload.callerId });
    } else {
      await peerObj.peer.addIceCandidate(payload.signal as RTCIceCandidateInit);
    }
  };

  private onReceivingReturnedSignal = async (payload: { signal: RTCSessionDescriptionInit; id: string }) => {
    const peerObj = this.userManager.getPeers().find((p) => p.peerId === payload.id);
    if (!peerObj) return;
    await peerObj.peer.setRemoteDescription(payload.signal);
  };

  private onUserLeft = (data: { socketId: string; hostSocketId?: string | null; raisedHands?: string[] }) => {
    console.log("👋 [RoomManager] user-left:", data.socketId);
    this.userManager.removeUser(data.socketId);
    this.userManager.removePeer(data.socketId);
    if (data.hostSocketId !== undefined) this.hostSocketId = data.hostSocketId ?? null;
    if (data.raisedHands) this.raisedHands = new Set(data.raisedHands);
    this.notifyUsersUpdate();
  };

  private onHandRaised = (data: { socketId: string }) => {
    console.log(`✋ [RoomManager] hand-raised received from server for: ${data.socketId}`);
    this.raisedHands.add(data.socketId);
    this.notifyUsersUpdate();
  };

  private onHandLowered = (data: { socketId: string }) => {
    console.log(`👇 [RoomManager] hand-lowered received from server for: ${data.socketId}`);
    this.raisedHands.delete(data.socketId);
    this.notifyUsersUpdate();
  };

  private onRoomLocked = (data: { isLocked: boolean }) => {
    this.isLocked = data.isLocked ?? false;
    this.notifyUsersUpdate();
  };

  private onMutedByHost = () => {
    const stream = this.localStream;
    if (stream) {
      stream.getAudioTracks().forEach(t => {
        t.enabled = false;
        console.log(`🔇 [RoomManager] Host forced mute on track ${t.id}`);
      });
    }
  };

  private onRemovedByHost = () => {
    socket.emit("leave-room", { roomCode: this.roomCode });
    if (typeof window !== "undefined") window.location.href = "/dashboard";
  };

  private onPrivacyUpdated = (data: { isPrivate: boolean }) => {
    console.log("🔒 [RoomManager] Privacy updated:", data.isPrivate);
    this.isPrivate = data.isPrivate;
    this.notifyUsersUpdate();
  };

  private onWaitingForAdmission = () => {
    this.isWaitingForAdmission = true;
    this.onRoomStateUpdate?.({ hostSocketId: this.hostSocketId, isLocked: true, isPrivate: this.isPrivate, isWaitingForAdmission: true, waitlist: this.waitlist });
  };

  private onAdmitted = () => {
    this.isWaitingForAdmission = false;
    this.onRoomStateUpdate?.({ hostSocketId: this.hostSocketId, isLocked: this.isLocked, isPrivate: this.isPrivate, isWaitingForAdmission: false, waitlist: this.waitlist });
  };

  private onWaitlistUpdated = (data: { waitlist?: WaitlistEntry[] }) => {
    const list = data.waitlist ?? [];
    this.waitlist = list;
    this.onRoomStateUpdate?.({ hostSocketId: this.hostSocketId, isLocked: this.isLocked, isPrivate: this.isPrivate, isWaitingForAdmission: this.isWaitingForAdmission, waitlist: list });
  };

  private onUserMuted = (data: { socketId: string }) => {
    this.userManager.setUserMuted(data.socketId, true);
    this.notifyUsersUpdate();
  };

  private onUserUnmuted = (data: { socketId: string }) => {
    this.userManager.setUserMuted(data.socketId, false);
    this.notifyUsersUpdate();
  };

  private onRoomReaction = (data: { socketId: string; emoji: string }) => {
    console.log("🎭 [RoomManager] Room reaction:", data.emoji, "from", data.socketId);
    this.userManager.setUserReaction(data.socketId, data.emoji);
    this.notifyUsersUpdate();

    // Trigger the callback if registered so UI can show the floating reaction
    if (this.onRoomStateUpdate) {
      this.onRoomStateUpdate({
        hostSocketId: this.hostSocketId,
        isLocked: this.isLocked,
        isPrivate: this.isPrivate,
        isWaitingForAdmission: this.isWaitingForAdmission,
        waitlist: this.waitlist,
        ownerId: this.ownerId,
        lastReaction: { id: Date.now(), emoji: data.emoji, socketId: data.socketId }
      });
    }
  };

  // ─── Register all socket listeners ───
  private setupSocketListeners(): void {
    socket.on("connect", this.onConnect);
    socket.on("connect_error", this.onConnectError);
    socket.on("room-users", this.onRoomUsers);
    socket.on("room-state", this.onRoomState);
    socket.on("user-joined", this.onUserJoined);
    socket.on("receiving-signal", this.onReceivingSignal);
    socket.on("receiving-returned-signal", this.onReceivingReturnedSignal);
    socket.on("user-left", this.onUserLeft);
    socket.on("hand-raised", this.onHandRaised);
    socket.on("hand-lowered", this.onHandLowered);
    socket.on("room-locked", this.onRoomLocked);
    socket.on("privacy-updated", this.onPrivacyUpdated);
    socket.on("muted-by-host", this.onMutedByHost);
    socket.on("removed-by-host", this.onRemovedByHost);
    socket.on("waiting-for-admission", this.onWaitingForAdmission);
    socket.on("admitted", this.onAdmitted);
    socket.on("waitlist-updated", this.onWaitlistUpdated);
    socket.on("user-muted", this.onUserMuted);
    socket.on("user-unmuted", this.onUserUnmuted);
    socket.on("room-reaction", this.onRoomReaction);

    // Set self socket ID if already connected
    if (socket.id) {
      this.userManager.setSelfSocketId(socket.id);
    }
  }

  async joinRoom(roomId: string, username: string, userId?: string): Promise<void> {
    this.roomCode = roomId;
    this.currentUserName = username;
    this.currentUserId = userId || (typeof window !== "undefined" ? localStorage.getItem("userId") : null) || "";
    this.initialized = false;

    console.log("🚀 [RoomManager] Joining room:", roomId, "as", username, "(userId:", this.currentUserId, ")");

    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log("🎙️ [RoomManager] MediaStream acquired.");
      if (this.localStream) {
        const { createAudioAnalyser } = await import("./audioAnalysis");
        this.localAnalyser = createAudioAnalyser(this.localStream);
        console.log("📊 [RoomManager] Local analyser created.");
      }
    } catch (err) {
      console.warn("⚠️ [RoomManager] Mic not available:", err);
      // Continue without mic — mute button still works as UI indicator
    }

    socket.emit("join-room", {
      roomCode: roomId,
      roomId,
      name: username,
      userId: this.currentUserId,
    });
  }

  leaveRoom() {
    socket.emit("leave-room", { roomCode: this.roomCode });
  }

  toggleMute(isMuted: boolean) {
    socket.emit("toggle-mute", { roomCode: this.roomCode, isMuted });
  }

  sendRoomReaction(emoji: string) {
    socket.emit("room-reaction", { roomCode: this.roomCode, emoji });
  }

  raiseHand() {
    console.log(`📢 [RoomManager] Emitting raise-hand (Self socket.id: ${socket.id})`);
    socket.emit("raise-hand", { roomCode: this.roomCode });
  }
  lowerHand() {
    console.log(`📢 [RoomManager] Emitting lower-hand (Self socket.id: ${socket.id})`);
    socket.emit("lower-hand", { roomCode: this.roomCode });
  }
  lowerParticipantHand(targetSocketId: string) {
    console.log(`📢 [RoomManager] Host emitting lower-hand for participant: ${targetSocketId}`);
    socket.emit("lower-participant-hand", { roomCode: this.roomCode, targetSocketId });
  }
  lockRoom() { socket.emit("lock-room", { roomCode: this.roomCode }); }
  unlockRoom() { socket.emit("unlock-room", { roomCode: this.roomCode }); }
  togglePrivacy(isPrivate: boolean) { socket.emit("toggle-privacy", { roomCode: this.roomCode, isPrivate }); }
  muteParticipant(targetSocketId: string) { socket.emit("mute-participant", { roomCode: this.roomCode, targetSocketId }); }
  removeParticipant(targetSocketId: string) { socket.emit("remove-participant", { roomCode: this.roomCode, targetSocketId }); }
  admitParticipant(socketId: string) { socket.emit("admit-participant", { roomCode: this.roomCode, socketId }); }

  getHostSocketId(): string | null { return this.hostSocketId; }
  getIsLocked(): boolean { return this.isLocked; }
  getRaisedHands(): Set<string> { return new Set(this.raisedHands); }
  getLocalStream(): MediaStream | null { return this.localStream; }
  getLocalAnalyser(): AudioAnalyser | null { return this.localAnalyser; }
  getActiveSpeakerAnalyser(): AudioAnalyser | null {
    const users = this.userManager.getUsers();
    // Remote speaker check
    const remoteSpeaker = users.find((u) => !u.isSelf && u.isSpeaking);
    if (remoteSpeaker) {
      const peer = this.userManager.getPeers().find((p) => p.peerId === remoteSpeaker.id);
      if (peer?.analyser) return peer.analyser;
    }
    // Local fallback
    const self = users.find((u) => u.isSelf);
    if (self?.isSpeaking && this.localAnalyser) return this.localAnalyser;
    return null;
  }
  getUsers(): User[] { return this.userManager.getUsers(); }
  getPeers(): PeerConnection[] { return this.userManager.getPeers(); }

  attachAnalyserToPeer(peerId: string, analyser: AudioAnalyser): void {
    this.userManager.attachAnalyserToPeer(peerId, analyser);
  }

  updateSpeakingStatus(): User[] {
    const users = this.userManager.updateSpeakingStatus();

    // Auto-lower hand if speaking for > 5s
    const self = users.find((u) => u.isSelf);
    if (self) {
      if (this.localAnalyser) {
        self.isSpeaking = isUserSpeaking(this.localAnalyser);
        self.totalSpeakingTime = (self.totalSpeakingTime || 0) + (self.isSpeaking ? 0.1 : 0);
      }

      if (self.isSpeaking) {
        if (this.localSpeakingStartTime === null) {
          this.localSpeakingStartTime = Date.now();
        } else if (this.localSpeakingStartTime !== Infinity && Date.now() - this.localSpeakingStartTime > 5000) {
          if (this.raisedHands.has(self.id)) {
            console.log("✋ [RoomManager] Auto-lowering hand (speaking > 5s)");
            this.lowerHand();
            this.localSpeakingStartTime = Infinity; // don't repeat until stop speaking
          }
        }
      } else {
        this.localSpeakingStartTime = null;
      }
    }

    return this.mergeUsersWithState(users);
  }

  cleanup(): void {
    if (this.roomCode) socket.emit("leave-room", { roomCode: this.roomCode });

    // Remove ONLY our specific named handlers — never socket.off(event) without a ref
    socket.off("connect", this.onConnect);
    socket.off("connect_error", this.onConnectError);
    socket.off("room-users", this.onRoomUsers);
    socket.off("room-state", this.onRoomState);
    socket.off("user-joined", this.onUserJoined);
    socket.off("receiving-signal", this.onReceivingSignal);
    socket.off("receiving-returned-signal", this.onReceivingReturnedSignal);
    socket.off("user-left", this.onUserLeft);
    socket.off("hand-raised", this.onHandRaised);
    socket.off("hand-lowered", this.onHandLowered);
    socket.off("room-locked", this.onRoomLocked);
    socket.off("privacy-updated", this.onPrivacyUpdated);
    socket.off("muted-by-host", this.onMutedByHost);
    socket.off("removed-by-host", this.onRemovedByHost);
    socket.off("waiting-for-admission", this.onWaitingForAdmission);
    socket.off("admitted", this.onAdmitted);
    socket.off("waitlist-updated", this.onWaitlistUpdated);
    socket.off("user-muted", this.onUserMuted);
    socket.off("user-unmuted", this.onUserUnmuted);
    socket.off("room-reaction", this.onRoomReaction);

    this.userManager.cleanupPeers();
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track.stop());
    }
  }
}