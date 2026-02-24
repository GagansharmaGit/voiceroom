"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { RecordingAccessManager, RequestRecordingAccess, RecordingsList } from "@/components/RecordingAccess";
import RecordingRequestModal from "@/components/RecordingRequestModal";
import SubmissionModal from "@/components/Dashboard/SubmissionModal";
import MeetingSchedulerModal from "@/components/Dashboard/MeetingSchedulerModal";


interface Room {
  _id: string;
  name: string;
  roomCode: string;
  createdBy: any;
  scheduledTime?: string;
  participants: any[];
  isPrivate?: boolean;
}

const DASHBOARD_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600&display=swap');
  body { background: #000; overflow-x: hidden; font-family: 'Outfit', sans-serif; }
  
  @keyframes drift1 {
    0%,100% { transform: translate(0,0); }
    40%     { transform: translate(14px,-22px); }
    70%     { transform: translate(-8px,10px); }
  }
  @keyframes drift2 {
    0%,100% { transform: translate(0,0); }
    50%     { transform: translate(-20px,-18px); }
  }
  .anim-drift1 { animation: drift1 11s ease-in-out infinite; }
  .anim-drift2 { animation: drift2 14s ease-in-out infinite; }
  .anim-drift1-rev { animation: drift1 18s ease-in-out infinite reverse; }

  .orb-purple { background: radial-gradient(circle, rgba(110,70,240,0.09), transparent 70%); }
  .orb-white  { background: radial-gradient(circle, rgba(255,255,255,0.04), transparent 70%); }
  .orb-blue   { background: radial-gradient(circle, rgba(60,140,255,0.07),  transparent 70%); }
  
  .noise {
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
    background-size: 180px 180px;
  }
`;

function BackgroundLayers() {
  return (
    <>
      <div className="noise fixed inset-0 z-[2] pointer-events-none opacity-[0.04]" />
      <div className="orb-purple anim-drift1 fixed rounded-full pointer-events-none z-0 blur-[90px]" style={{ width: 500, height: 500, top: "-5%", left: "-5%" }} />
      <div className="orb-white anim-drift2 fixed rounded-full pointer-events-none z-0 blur-[80px]" style={{ width: 400, height: 400, bottom: "-5%", right: "-5%" }} />
      <div className="orb-blue anim-drift1-rev fixed rounded-full pointer-events-none z-0 blur-[80px]" style={{ width: 320, height: 320, bottom: "20%", left: "5%" }} />
    </>
  );
}

function normalizeRoomCodeOrLink(input: string) {
  const trimmed = input.trim();
  if (!trimmed) return "";

  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const url = new URL(trimmed);
      const parts = url.pathname.split("/").filter(Boolean);
      return (parts[parts.length - 1] || "").toUpperCase();
    }
  } catch {
    // fall through
  }

  if (trimmed.includes("/")) {
    const parts = trimmed.split("/").filter(Boolean);
    return (parts[parts.length - 1] || "").toUpperCase();
  }

  return trimmed.toUpperCase();
}

function ScheduledCountdown({ scheduledTime }: { scheduledTime?: string }) {
  const [countdown, setCountdown] = useState<string | null>(null);

  useEffect(() => {
    if (!scheduledTime) return;
    const target = new Date(scheduledTime).getTime();
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) { setCountdown(null); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setCountdown(`${h > 0 ? h + "h " : ""}${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [scheduledTime]);

  if (!countdown) return null;
  return (
    <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 mt-1">
      <span className="text-[10px]">⏰</span>
      <span className="text-[10px] text-amber-400/80 font-mono font-bold">{countdown}</span>
    </div>
  );
}

function JoinExistingRoomHelper() {
  const router = useRouter();
  const [value, setValue] = useState("");

  const handleJoin = () => {
    const code = normalizeRoomCodeOrLink(value);
    if (!code) return;
    router.push(`/room/${code}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-white/30 uppercase tracking-widest pl-1">
          Quick Access
        </span>
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Enter room code or link"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleJoin()}
          className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm text-white placeholder-white/20 focus:outline-none focus:border-white/20 transition"
        />
        <button
          type="button"
          onClick={handleJoin}
          disabled={!value.trim()}
          className="px-6 py-3 rounded-xl text-sm font-bold bg-white text-black hover:bg-[#f0f0f0] disabled:bg-white/10 disabled:text-white/20 transition shadow-lg"
        >
          Join
        </button>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const pathname = usePathname();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [currentUser, setCurrentUser] = useState<{ _id: string; email: string; name: string; isAdmin?: boolean } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isRecordingModalOpen, setIsRecordingModalOpen] = useState(false);
  const [initialRoomCode, setInitialRoomCode] = useState("");
  const [createError, setCreateError] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState<Room | null>(null);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState("");
  const [isPrivateCreate, setIsPrivateCreate] = useState(false);
  const [showSubmissionModal, setShowSubmissionModal] = useState(false);
  const [submissionType, setSubmissionType] = useState<"feature" | "bug">("feature");
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  const openRecordingModal = (code: string = "") => {
    setInitialRoomCode(code);
    setIsRecordingModalOpen(true);
  };

  useEffect(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
    if (!token) {
      router.push(`/`);
    } else {
      fetchUserData();
      fetchRooms();
    }
  }, [router, pathname]);

  const fetchUserData = async () => {
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        if (data.name) {
          localStorage.setItem("userName", data.name);
          sessionStorage.setItem("username", data.name);
        }
        if (data._id) {
          localStorage.setItem("userId", data._id);
        }
        setCurrentUser(data);
        setIsAdmin(data.isAdmin === true);
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
    }
  };

  const fetchRooms = async () => {
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/rooms/user/my-rooms`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.ok) throw new Error("Failed to fetch rooms");
      const data = await response.json();
      setRooms(data);
    } catch (error) {
      console.error("Error fetching rooms:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const createRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError("");
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/rooms`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ name: roomName, isPrivate: isPrivateCreate }),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        setCreateError(data.error || "Failed to create room");
        return;
      }
      
      setRooms([data.room, ...rooms]);
      setShowCreateModal(false);
      setRoomName("");
    } catch (error: any) {
      console.error("Error creating room:", error);
      setCreateError("Connection error. Please try again.");
    }
  };

  const confirmDelete = async () => {
    if (!roomToDelete) return;
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/rooms/${roomToDelete._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.ok) throw new Error("Failed to delete room");
      setRooms(rooms.filter(r => r._id !== roomToDelete._id));
      setShowDeleteModal(false);
      setRoomToDelete(null);
    } catch (error) {
      console.error("Error deleting room:", error);
    }
  };

  const handleCopyLink = (roomCode: string) => {
    const link = `${window.location.origin}/room/${roomCode}`;
    navigator.clipboard.writeText(link);
    setCopiedLink(link);
    setShowCopyModal(true);
    setTimeout(() => setShowCopyModal(false), 3000);
  };

  return (
    <div className="relative min-h-screen">
      <style>{DASHBOARD_STYLES}</style>
      <BackgroundLayers />
      
      <div className="relative z-10 flex flex-col min-h-screen">
        <header className="sticky top-0 z-[100] border-b border-white/5 bg-black/40 backdrop-blur-md px-10 py-6">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link href="/" className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1.7">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
                </svg>
              </Link>
              <h1 className="text-sm font-bold tracking-widest uppercase text-white/40">VoiceRoom Dashboard</h1>
            </div>

            <div className="flex items-center gap-4">
              <Link
                href="/hire-me"
                className="px-4 py-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-bold hover:bg-indigo-500/20 transition flex items-center gap-2"
              >
                <span>🚀</span>
                Hire Gagan
              </Link>
              <button
                onClick={() => setShowScheduleModal(true)}
                className="px-4 py-2 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-bold hover:bg-purple-500/20 transition flex items-center gap-2"
              >
                <span>📅</span>
                Schedule
              </button>
              <div className="w-px h-6 bg-white/10 mx-1" />

              <button 
                onClick={() => openRecordingModal()}
                className="px-5 py-2.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/70 hover:text-white text-sm font-semibold transition-all flex items-center gap-2 group"
              >
                <span className="opacity-40 group-hover:opacity-100 transition">🎙️</span>
                Request Access
              </button>
              <button 
                onClick={() => setShowCreateModal(true)}
                className="px-5 py-2.5 rounded-2xl bg-white text-black hover:bg-[#f0f0f0] text-sm font-bold transition-all shadow-[0_4px_20px_rgba(255,255,255,0.15)] flex items-center gap-2"
              >
                <span>+</span>
                New Room
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 p-10">
          <div className="max-w-7xl mx-auto">
            {/* ── Main Content Grid ── */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column: Stats & Meta */}
              <div className="lg:col-span-4 lg:sticky lg:top-10 lg:self-start space-y-8">
                {/* Join Section */}
                <div className="bg-[#0A0A0A] border border-white/5 rounded-[32px] p-8 shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-[60px] rounded-full group-hover:bg-indigo-500/20 transition-all duration-700" />
                  <JoinExistingRoomHelper />
                </div>

                {/* Info Card */}
                <div className="bg-indigo-500/5 border border-indigo-500/10 rounded-[32px] p-8 space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 flex items-center justify-center text-xl mb-2">📂</div>
                  <h3 className="text-lg font-bold text-indigo-100">Recording Access</h3>
                  <p className="text-sm text-indigo-300/60 leading-relaxed">
                    Want to listen to a past room? Enter the room code and request access from the owner. Once approved, it will appear in your manager.
                  </p>
                  <button 
                    onClick={() => openRecordingModal()}
                    className="w-full py-3 rounded-2xl bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 text-[13px] font-bold transition border border-indigo-500/20"
                  >
                    Enter Code to Request Access
                  </button>
                </div>

                <button
                  onClick={() => {
                    localStorage.removeItem("authToken");
                    router.push("/");
                  }}
                  className="w-full py-3 rounded-2xl bg-red-500/5 hover:bg-red-500/10 text-red-400/60 hover:text-red-400 text-[11px] font-bold transition border border-red-500/10 uppercase tracking-widest"
                >
                  Logout Session
                </button>

                <div className="flex gap-4">
                  <button
                    onClick={() => {
                      setSubmissionType("feature");
                      setShowSubmissionModal(true);
                    }}
                    className="flex-1 py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-white/40 hover:text-white text-[10px] font-bold transition border border-white/5 uppercase tracking-widest"
                  >
                    💡 Feature Request
                  </button>
                  <button
                    onClick={() => {
                      setSubmissionType("bug");
                      setShowSubmissionModal(true);
                    }}
                    className="flex-1 py-3 rounded-2xl bg-white/5 hover:bg-white/10 text-white/40 hover:text-white text-[10px] font-bold transition border border-white/5 uppercase tracking-widest"
                  >
                    🐞 Report Bug
                  </button>
                  <Link
                    href="/architecture"
                    className="flex-1 py-3 rounded-2xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 hover:text-white text-[10px] font-bold transition border border-indigo-500/20 uppercase tracking-widest flex items-center justify-center gap-1.5"
                  >
                    🏗️ Working
                  </Link>
                </div>
              </div>

              {/* Right Column: Managers */}
              <div className="lg:col-span-8 space-y-8">
                {/* Hire Me Highlight Banner */}
                <Link href="/hire-me" className="block group">
                  <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-indigo-500/10 border border-white/5 rounded-[32px] p-10 relative overflow-hidden transition-all duration-500 hover:border-indigo-500/30">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 blur-[80px] rounded-full -mr-20 -mt-20 group-hover:bg-indigo-500/20 transition-all duration-700" />
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
                      <div className="space-y-3">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-[10px] font-bold text-indigo-300 uppercase tracking-widest">
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                          </span>
                          Available for Hire
                        </div>
                        <h2 className="text-3xl font-bold tracking-tight text-white group-hover:text-glow transition-all">Looking for a Backend Maverick?</h2>
                        <p className="text-white/40 text-sm max-w-lg leading-relaxed">
                          Gagan Sharma is specialized in high-throughput systems, real-time data streaming (Kafka/Socket.IO), and database optimization.
                        </p>
                      </div>
                      <div className="shrink-0">
                        <div className="w-14 h-14 rounded-2xl bg-white text-black flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform duration-500">
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="7" y1="17" x2="17" y2="7" />
                            <polyline points="7 7 17 7 17 17" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>

                {/* Rooms Grid */}
                <section className="bg-[#0A0A0A] border border-white/5 rounded-[32px] overflow-hidden shadow-2xl">
                  <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-purple-500/20 flex items-center justify-center text-sm">🏠</div>
                      <h2 className="text-lg font-bold">Your Rooms</h2>
                    </div>
                  </div>
                  <div className="p-8">
                    {isLoading ? (
                      <div className="flex justify-center items-center h-48 text-white/20">Loading rooms...</div>
                    ) : rooms.length === 0 ? (
                      <div className="text-center py-12 bg-white/[0.01] rounded-3xl border border-dashed border-white/5">
                        <p className="text-white/20 text-sm font-medium">No rooms yet.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {rooms.map((room) => (
                          <div
                            key={room._id}
                            className="relative overflow-hidden bg-white/5 backdrop-blur-xl rounded-[24px] p-6 border border-white/10 hover:border-white/30 transition cursor-pointer group"
                            onClick={() => router.push(`/room/${room.roomCode}`)}
                          >
                            <div className="flex flex-col h-full">
                              <div className="flex items-center justify-between mb-2">
                                <h3 className="text-xl font-bold text-white truncate">{room.name}</h3>
                                {room.isPrivate && (
                                  <span className="text-xs" title="Private Room">🔒</span>
                                )}
                              </div>
                              <ScheduledCountdown scheduledTime={room.scheduledTime} />
                              <p className="text-[10px] text-white/30 truncate uppercase tracking-widest mb-6 mt-1">Room Code: {room.roomCode}</p>
                              <div className="mt-auto flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                                  <span className="text-[10px] uppercase font-bold text-white/30">{room.participants.length} Active</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCopyLink(room.roomCode);
                                    }}
                                    className="w-8 h-8 rounded-xl bg-white/5 text-white/50 flex items-center justify-center hover:bg-white/10 transition opacity-0 group-hover:opacity-100"
                                    title="Copy Invite Link"
                                  >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                                    </svg>
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setRoomToDelete(room);
                                      setShowDeleteModal(true);
                                    }}
                                    className="w-8 h-8 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-500/20 transition opacity-0 group-hover:opacity-100"
                                    title="Delete Room"
                                  >
                                    ✕
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                {/* Recordings Section */}
                <section className="bg-[#0A0A0A] border border-white/5 rounded-[32px] overflow-hidden shadow-2xl">
                  <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center text-sm">📼</div>
                      <h2 className="text-lg font-bold">Room recordings</h2>
                    </div>
                  </div>
                  <div className="p-8 space-y-10">
                    <RecordingsList />
                    <RecordingAccessManager />
                  </div>
                </section>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Create Room Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[110] p-4">
          <div className="bg-[#0A0A0A] rounded-[32px] p-8 max-w-md w-full border border-emerald-500/20 shadow-[0_0_50px_rgba(16,185,129,0.1)] relative overflow-hidden">
             <div className="absolute -top-24 -left-24 w-48 h-48 bg-emerald-500/10 blur-[80px] rounded-full pointer-events-none" />
            
            <h2 className="text-2xl font-bold text-white mb-2">Create Room</h2>
            <p className="text-xs text-white/40 mb-8 leading-relaxed">
              Launch a shared voice space. You can invite others via link once created.
            </p>
            
            <form onSubmit={createRoom} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-semibold text-white/30 uppercase tracking-widest pl-1">
                  Room Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Design Sync"
                  value={roomName}
                  onChange={(e) => {
                    setRoomName(e.target.value);
                    setCreateError("");
                  }}
                  className={`w-full px-5 py-4 bg-white/5 border ${createError ? 'border-red-500/50' : 'border-white/10'} rounded-2xl text-white placeholder:text-white/20 focus:outline-none focus:border-emerald-500/50 transition`}
                  required
                />
                {createError && (
                  <p className="text-[10px] text-red-400 font-bold uppercase tracking-wider pl-1 mt-1 animate-pulse">
                    ⚠️ {createError}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 px-1">
                <button
                  type="button"
                  onClick={() => setIsPrivateCreate(!isPrivateCreate)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-300 ${isPrivateCreate ? 'bg-red-500/10 border-red-500/50 text-red-400' : 'bg-white/5 border-white/10 text-white/30'}`}
                >
                  <span className="text-sm">{isPrivateCreate ? '🔒' : '🔓'}</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest">{isPrivateCreate ? 'Private (Invite Only)' : 'Public (Anyone can join)'}</span>
                </button>
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="flex-1 py-4 bg-emerald-500 text-black rounded-2xl text-sm font-bold hover:bg-emerald-400 transition shadow-[0_4px_20px_rgba(16,185,129,0.25)]"
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setCreateError("");
                  }}
                  className="px-6 py-4 bg-white/5 text-white/60 rounded-2xl text-sm font-bold hover:bg-white/10 transition border border-white/5"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[110] p-4">
          <div className="bg-[#0A0A0A] rounded-[32px] p-8 max-w-sm w-full border border-red-500/20 shadow-2xl relative overflow-hidden text-center">
            <div className="w-16 h-16 rounded-3xl bg-red-500/10 flex items-center justify-center text-2xl mx-auto mb-6 border border-red-500/20">
              🗑️
            </div>
            <h2 className="text-xl font-bold text-white mb-2">Delete Room?</h2>
            <p className="text-xs text-white/40 mb-8 leading-relaxed">
              Are you sure you want to delete <span className="text-white font-bold">"{roomToDelete?.name}"</span>? This action cannot be undone.
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={confirmDelete}
                className="w-full py-4 bg-red-500 text-white rounded-2xl text-sm font-bold hover:bg-red-600 transition shadow-lg"
              >
                Delete Forever
              </button>
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setRoomToDelete(null);
                }}
                className="w-full py-4 bg-white/5 text-white/60 rounded-2xl text-sm font-bold hover:bg-white/10 transition border border-white/5"
              >
                Keep Room
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Link Copied Toast/Modal */}
      {showCopyModal && (
        <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[200] animate-in fade-in slide-in-from-bottom-5 duration-500">
          <div className="bg-emerald-500 text-black px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 font-bold text-sm">
            <span className="text-lg">🔗</span>
            Link Copied to Clipboard!
          </div>
        </div>
      )}

      <SubmissionModal 
        isOpen={showSubmissionModal} 
        onClose={() => setShowSubmissionModal(false)} 
        type={submissionType}
      />

      <RecordingRequestModal 
        isOpen={isRecordingModalOpen} 
        onClose={() => setIsRecordingModalOpen(false)} 
        initialRoomCode={initialRoomCode}
      />

      <MeetingSchedulerModal 
        isOpen={showScheduleModal} 
        onClose={() => setShowScheduleModal(false)} 
      />
    </div>
  );
}
