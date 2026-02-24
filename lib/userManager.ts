import { AudioAnalyser, isUserSpeaking } from "./audioAnalysis";

export interface User {
  id: string; // socketId
  userId?: string; // DB userId
  name: string;
  isSelf: boolean;
  isSpeaking?: boolean;
  isMuted?: boolean;
  handRaised?: boolean;
  lastReaction?: string;
  lastReactionTime?: number;
  totalSpeakingTime?: number; // In seconds
}

export interface PeerConnection {
  peerId: string;
  peer: RTCPeerConnection;
  analyser?: AudioAnalyser;
}

export class UserManager {
  private users: User[] = [];
  private peers: PeerConnection[] = [];

  constructor() { }

  // Initialize users when joining room
  initializeUsers(currentUserId: string, currentUserName: string, incomingUsers: { id: string; userId?: string; name: string; isMuted?: boolean }[]): User[] {
    this.users = [
      {
        id: currentUserId,
        userId: typeof window !== "undefined" ? localStorage.getItem("userId") || undefined : undefined,
        name: currentUserName,
        isSelf: true,
        isSpeaking: false,
      },
      ...incomingUsers.map((user) => ({
        id: user.id,
        userId: user.userId,
        name: user.name,
        isSelf: false,
        isMuted: user.isMuted,
        isSpeaking: false,
      })),
    ];
    return this.users;
  }

  // Add a new user
  addUser(user: { id: string; userId?: string; name: string; isMuted?: boolean }): User[] {
    if (this.users.find(u => u.id === user.id)) return this.users;
    const newUser: User = {
      id: user.id,
      userId: user.userId,
      name: user.name,
      isSelf: false,
      isMuted: user.isMuted,
      isSpeaking: false,
    };
    this.users = [...this.users, newUser];
    return this.users;
  }

  // Update self-user's socket ID if it was initially unknown or changed
  setSelfSocketId(newId: string): User[] {
    this.users = this.users.map((u) => u.isSelf ? { ...u, id: newId } : u);
    return this.users;
  }

  // Remove a user
  removeUser(userId: string): User[] {
    this.users = this.users.filter((user) => user.id !== userId);
    return this.users;
  }

  setUserMuted(id: string, isMuted: boolean): User[] {
    this.users = this.users.map((u) => (u.id === id ? { ...u, isMuted } : u));
    return this.users;
  }

  setUserReaction(id: string, emoji: string): User[] {
    this.users = this.users.map((u) =>
      u.id === id ? { ...u, lastReaction: emoji, lastReactionTime: Date.now() } : u
    );
    return this.users;
  }

  // Update speaking status for all users
  updateSpeakingStatus(): User[] {
    this.users = this.users.map(user => {
      if (user.isSelf) return user;

      const peerObj = this.peers.find(p => p.peerId === user.id);
      if (!peerObj?.analyser) return { ...user, isSpeaking: false };

      const isSpeaking = isUserSpeaking(peerObj.analyser);
      const totalSpeakingTime = (user.totalSpeakingTime || 0) + (isSpeaking ? 0.1 : 0);
      return { ...user, isSpeaking, totalSpeakingTime };
    });

    return this.users;
  }

  // Add a peer connection
  addPeer(peerConnection: PeerConnection): void {
    this.peers.push(peerConnection);
  }

  // Remove a peer connection
  removePeer(peerId: string): void {
    this.peers = this.peers.filter(p => p.peerId !== peerId);
  }

  // Attach analyser to peer
  attachAnalyserToPeer(peerId: string, analyser: AudioAnalyser): void {
    const peerObj = this.peers.find(p => p.peerId === peerId);
    if (peerObj) {
      peerObj.analyser = analyser;
    }
  }

  // Get current users
  getUsers(): User[] {
    return this.users;
  }

  // Get current peers
  getPeers(): PeerConnection[] {
    return this.peers;
  }

  // Clean up all peers
  cleanupPeers(): void {
    this.peers.forEach(p => p.peer.close());
    this.peers = [];
  }
}