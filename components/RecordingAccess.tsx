"use client";

import { useState, useEffect } from "react";

interface Request {
  _id: string;
  roomCode: string;
  userId: { _id: string; name: string; email: string };
  status: "pending" | "approved" | "rejected";
}

export function RecordingAccessManager({ roomCode }: { roomCode?: string }) {
  const [requests, setRequests] = useState<Request[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchRequests = async () => {
    try {
      const token = localStorage.getItem("authToken");
      const url = roomCode
        ? `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/recording-requests/room/${roomCode}/pending`
        : `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/recording-requests/pending/all`;
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setRequests(data);
      }
    } catch (error) {
      console.error("Error fetching requests:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Poll every 8 seconds so host sees new requests without reload
  useEffect(() => {
    fetchRequests();
    const interval = setInterval(fetchRequests, 8000);
    return () => clearInterval(interval);
  }, [roomCode]);

  const handleAction = async (requestId: string, status: "approved" | "rejected") => {
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/recording-requests/${requestId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      );
      if (response.ok) {
        setRequests(requests.filter((r) => r._id !== requestId));
      }
    } catch (error) {
      console.error("Error updating request:", error);
    }
  };

  if (isLoading) return <div className="text-[10px] text-white/30">Loading requests...</div>;
  if (requests.length === 0) {
    return (
      <div className="mt-4 border-t border-white/5 pt-3">
        <p className="text-[10px] text-white/20 italic">No pending recording requests</p>
      </div>
    );
  }

  return (
    <div className="mt-4 border-t border-white/5 pt-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-[10px] font-semibold text-white/50 uppercase tracking-widest">
          Recording Access Requests
        </h4>
        <span className="text-[9px] text-indigo-400/60 animate-pulse">● live</span>
      </div>
      <div className="space-y-2">
        {requests.map((req) => (
          <div
            key={req._id}
            className="flex items-center justify-between p-2 rounded-lg bg-white/3 border border-white/5"
          >
            <div className="flex flex-col">
              <span className="text-xs text-white/80 font-medium">{req.userId.name}</span>
              <span className="text-[10px] text-white/30">{req.userId.email}</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleAction(req._id, "approved")}
                className="px-2 py-1 rounded bg-green-500/10 text-green-400 text-[10px] border border-green-500/20 hover:bg-green-500/20 transition"
              >
                Approve
              </button>
              <button
                onClick={() => handleAction(req._id, "rejected")}
                className="px-2 py-1 rounded bg-red-500/10 text-red-400 text-[10px] border border-red-500/20 hover:bg-red-500/20 transition"
              >
                Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function RequestRecordingAccess({ roomCode }: { roomCode: string }) {
  const [status, setStatus] = useState<"none" | "pending" | "approved" | "rejected">("none");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkStatus();
  }, [roomCode]);

  const checkStatus = async () => {
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/recording-requests/my-requests`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (response.ok) {
        const data = await response.json();
        const request = data.find((r: any) => r.roomCode === roomCode);
        if (request) setStatus(request.status);
      }
    } catch (error) {
      console.error("Error checking request status:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequest = async () => {
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/recording-requests/request`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ roomCode }),
        }
      );
      if (response.ok) {
        setStatus("pending");
      }
    } catch (error) {
      console.error("Error requesting access:", error);
    }
  };

  if (isLoading) return null;

  if (status === "approved") {
    return (
      <div className="mt-2 text-[10px] text-green-400/80 font-medium flex items-center gap-1">
        <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
        Recording access granted
      </div>
    );
  }

  if (status === "pending") {
    return (
      <div className="mt-2 text-[10px] text-white/40 italic">
        Request pending approval...
      </div>
    );
  }

  if (status === "rejected") {
    return (
      <div className="mt-2 text-[10px] text-red-400/60 flex items-center gap-1">
        Request denied
      </div>
    );
  }

  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        handleRequest();
      }}
      className="mt-3 w-full py-2 rounded-lg bg-white/5 text-white/60 text-xs border border-white/10 hover:bg-white/10 hover:text-white transition"
    >
      Request Recording Access
    </button>
  );
}

export function RecordingsList() {
  const [recordings, setRecordings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(Date.now());

  const fetchRecordings = async () => {
    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/recording-requests/available`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (response.ok) {
        const data = await response.json();
        setRecordings(data);
      }
    } catch (error) {
      console.error("Error fetching recordings:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Poll every 15 seconds so new recordings appear without reload
  useEffect(() => {
    fetchRecordings();
    const interval = setInterval(fetchRecordings, 15000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) return <div className="text-[10px] text-white/30 text-center py-4">Loading recordings...</div>;
  if (recordings.length === 0) {
    return (
      <div className="text-center py-8 bg-white/[0.02] rounded-[24px] border border-white/5">
        <p className="text-sm text-white/20 italic font-medium">No recordings found</p>
        <p className="text-[10px] text-white/10 uppercase tracking-widest mt-1">Record a meeting to see it here</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {recordings.map((room) => (
        <div
          key={room._id}
          className="p-5 rounded-[24px] bg-white/[0.03] border border-white/5 hover:border-white/15 transition-all group relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 blur-[40px] rounded-full group-hover:bg-indigo-500/10 transition-all" />
          
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-white/90 truncate">{room.name}</h4>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[9px] text-white/30 uppercase tracking-widest font-semibold">{room.roomCode}</span>
                  <span className="w-1 h-1 rounded-full bg-white/10" />
                  <span className="text-[9px] text-white/30">{new Date(room.updatedAt).toLocaleDateString()}</span>
                </div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 flex items-center justify-center text-sm border border-indigo-500/10 group-hover:scale-110 transition-transform">
                🎙️
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <audio 
                controls 
                className="flex-1 h-8 opacity-60 hover:opacity-100 transition-opacity"
                src={`${process.env.NEXT_PUBLIC_BACKEND_URL}${room.recordingUrl}`}
                onPlay={() => console.log("🔊 Playing recording:", `${process.env.NEXT_PUBLIC_BACKEND_URL}${room.recordingUrl}`)}
                onError={(e) => console.error("❌ Audio playback error:", e)}
              />
              <a 
                href={`${process.env.NEXT_PUBLIC_BACKEND_URL}${room.recordingUrl}`}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center hover:bg-white/10 transition-colors"
                title="Download Recording"
              >
                📥
              </a>
            </div>
            
            <div className="mt-4 flex items-center justify-between">
               <span className="text-[9px] text-indigo-400/60 font-medium uppercase tracking-[0.2em]">Ready to listen</span>
               <div className="bg-white/5 px-2 py-1 rounded-lg border border-white/5">
                 <span className="text-[9px] text-white/20 font-mono">.webm</span>
               </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
