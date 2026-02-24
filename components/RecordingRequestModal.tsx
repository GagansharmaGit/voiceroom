"use client";

import React, { useState } from "react";
import { RequestRecordingAccess } from "./RecordingAccess";

interface RecordingRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRoomCode?: string;
}

export default function RecordingRequestModal({
  isOpen,
  onClose,
  initialRoomCode = "",
}: RecordingRequestModalProps) {
  const [roomCode, setRoomCode] = useState(initialRoomCode);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal Card */}
      <div className="relative w-full max-w-md bg-[#0A0A0A] border border-white/10 rounded-3xl p-8 shadow-2xl overflow-hidden">
        {/* Glow effect */}
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-indigo-500/10 blur-[80px] rounded-full pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-purple-500/10 blur-[80px] rounded-full pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/20 flex items-center justify-center text-xl">
                🎙️
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">Recording Access</h3>
                <p className="text-xs text-white/40">Request to hear a past meeting</p>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-white/5 text-white/40 hover:text-white transition"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          <div className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-semibold text-white/30 uppercase tracking-widest pl-1">
                Room Code
              </label>
              <input
                type="text"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="E.G. MORNING-SYNC"
                className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition"
              />
            </div>

            <div className="bg-white/3 border border-white/5 rounded-2xl p-4">
              <p className="text-[11px] text-white/50 leading-relaxed text-center italic">
                The room creator will receive your request. Once approved, you&apos;ll be able to listen to the recorded audio from your dashboard.
              </p>
            </div>

            <div className="pt-2">
              <RequestRecordingAccess roomCode={roomCode} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
