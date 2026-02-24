"use client";

import React, { useState, useEffect } from "react";

interface MeetingSchedulerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MeetingSchedulerModal({ isOpen, onClose }: MeetingSchedulerModalProps) {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    if (!isOpen) {
      setSuccessMessage(null);
      setError(null);
    }
  }, [isOpen]);
  
  // Calendar logic
  const [currentMonth, setCurrentMonth] = useState(new Date());
  
  const daysInMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const firstDayOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  
  const generateDays = () => {
    const days = [];
    const totalDays = daysInMonth(currentMonth);
    const firstDay = firstDayOfMonth(currentMonth);
    
    for (let i = 0; i < firstDay; i++) days.push(null);
    for (let i = 1; i <= totalDays; i++) days.push(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), i));
    
    return days;
  };

  const timeSlots = [
    "10:00 AM", "11:00 AM", "12:00 PM", "1:00 PM",
    "2:00 PM", "3:00 PM", "4:00 PM", "5:00 PM"
  ];

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !selectedTime || !title || !email) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/calendar/request`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          date: selectedDate.toISOString(),
          slot: selectedTime,
          title
        })
      });

      const data = await response.json();
      if (response.ok) {
        setSuccessMessage(data.message);
      } else {
        setError(data.error || "Failed to save meeting request");
      }
    } catch (err) {
      setError("Connection error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[200] p-4">
      <div className="bg-[#0A0A0A] rounded-[32px] p-8 max-w-2xl w-full border border-indigo-500/20 shadow-2xl relative overflow-hidden flex flex-col md:flex-row gap-8">
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-indigo-500/10 blur-[80px] rounded-full pointer-events-none" />
        
        {successMessage ? (
          <div className="w-full text-center py-12 space-y-6">
            <div className="w-20 h-20 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center text-3xl mx-auto border border-emerald-500/30">
              ✓
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold">Request Added!</h2>
              <p className="text-white/40 text-sm">{successMessage}</p>
            </div>
            <button onClick={onClose} className="w-full py-4 bg-white text-black rounded-2xl font-bold hover:bg-[#f0f0f0] transition shadow-xl mt-6">
              Got it
            </button>
          </div>
        ) : (
          <>
            {/* Left: Calendar */}
            <div className="flex-1 space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">Select Date</h3>
                <div className="flex gap-2">
                  <button onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() - 1)))} className="hover:text-indigo-400 transition">←</button>
                  <span className="text-xs font-bold uppercase tracking-widest">{currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
                  <button onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() + 1)))} className="hover:text-indigo-400 transition">→</button>
                </div>
              </div>
              
              <div className="grid grid-cols-7 gap-2 text-center">
                {['S','M','T','W','T','F','S'].map(d => <span key={d} className="text-[10px] font-bold text-white/20">{d}</span>)}
                {generateDays().map((date, i) => (
                  <button
                    key={i}
                    disabled={!date || date < new Date(new Date().setHours(0,0,0,0))}
                    onClick={() => date && setSelectedDate(date)}
                    className={`h-8 w-8 rounded-lg text-xs font-bold transition flex items-center justify-center
                      ${!date ? 'opacity-0 cursor-default' : 'hover:bg-indigo-500/20'}
                      ${date && selectedDate && date.toDateString() === selectedDate.toDateString() ? 'bg-indigo-500 text-white shadow-[0_0_15px_rgba(99,102,241,0.5)]' : 'text-white/60'}
                      disabled:opacity-10
                    `}
                  >
                    {date?.getDate()}
                  </button>
                ))}
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-bold">Select Time</h3>
                <div className="grid grid-cols-2 gap-2">
                  {timeSlots.map(t => (
                    <button
                      key={t}
                      onClick={() => setSelectedTime(t)}
                      className={`py-2 rounded-xl text-[10px] font-bold tracking-widest uppercase border transition
                        ${selectedTime === t ? 'bg-indigo-500/20 border-indigo-500/50 text-white' : 'bg-white/5 border-white/10 text-white/30 hover:bg-white/10'}
                      `}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Form */}
            <div className="flex-1 space-y-8 border-l border-white/5 md:pl-8">
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Meeting Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Backend Architecture Review"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm focus:outline-none focus:border-indigo-500/50 transition"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Your Email</label>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-sm focus:outline-none focus:border-indigo-500/50 transition"
                  />
                </div>
              </div>

              {error && <p className="text-[10px] text-red-400 font-bold uppercase">{error}</p>}

              <div className="space-y-3 pt-4">
                <button
                  onClick={handleSchedule}
                  disabled={isLoading || !selectedDate || !selectedTime || !title || !email}
                  className="w-full py-4 bg-indigo-500 text-white rounded-2xl text-sm font-bold hover:bg-indigo-400 disabled:opacity-50 transition shadow-2xl"
                >
                  {isLoading ? "Scheduling..." : "Create GMeet Event"}
                </button>
                <button
                  onClick={onClose}
                  className="w-full py-4 bg-white/5 text-white/60 rounded-2xl text-sm font-bold hover:bg-white/10 transition border border-white/5"
                >
                  Cancel
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
