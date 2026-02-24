"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter, usePathname } from "next/navigation";

export default function JoinRoomPage() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const roomCode = params.roomCode as string;
  const [isLoading, setIsLoading] = useState(true);
  const [room, setRoom] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("authToken") : null;

  // If user isn't logged in, force them through Google auth first.
  if (!token) {
    router.push(`/auth?redirect=${encodeURIComponent(pathname || `/join/${roomCode}`)}`);
    return;
  }

  const fetchRoom = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/rooms/${roomCode}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) throw new Error("Room not found");
      const data = await response.json();
      setRoom(data);

      // Redirect to actual room page
      setTimeout(() => {
        router.push(`/room/${roomCode}`);
      }, 1500);
    } catch (err) {
      setError("Room not found or expired");
    } finally {
      setIsLoading(false);
    }
  };

  fetchRoom();
}, [roomCode, router, pathname]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500 mx-auto mb-4"></div>
          <p className="text-white">Joining room...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800">
        <div className="text-center">
          <p className="text-red-400 mb-4">{error}</p>
          <button
            onClick={() => router.push("/")}
            className="px-4 py-2 bg-purple-500 text-white rounded-lg"
          >
            Go Home
          </button>
        </div>
      </div>
    );
  }

  return null;
}
