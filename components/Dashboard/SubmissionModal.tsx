"use client";

import { useState } from "react";

interface SubmissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "feature" | "bug";
}

export default function SubmissionModal({ isOpen, onClose, type }: SubmissionModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");
    setSuccess(false);

    try {
      const token = localStorage.getItem("authToken");
      const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/api/submissions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ type, title, description }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to submit");
      }

      setSuccess(true);
      setTitle("");
      setDescription("");
      setTimeout(() => {
        onClose();
        setSuccess(false);
      }, 2000);
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[110] p-4">
      <div className="bg-[#0A0A0A] rounded-[32px] p-8 max-w-md w-full border border-indigo-500/20 shadow-[0_0_50px_rgba(99,102,241,0.1)] relative overflow-hidden">
        <div className="absolute -top-24 -left-24 w-48 h-48 bg-indigo-500/10 blur-[80px] rounded-full pointer-events-none" />
        
        <h2 className="text-2xl font-bold text-white mb-2">
          {type === "feature" ? "Request a Feature" : "Report a Bug"}
        </h2>
        <p className="text-xs text-white/40 mb-8 leading-relaxed">
          {type === "feature" 
            ? "Tell us what you'd like to see in VoiceRoom! We appreciate your feedback." 
            : "Found something broken? Let us know so we can fix it for you."}
        </p>

        {success ? (
          <div className="text-center py-8">
            <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 flex items-center justify-center text-2xl mx-auto mb-4 border border-emerald-500/20">
              ✅
            </div>
            <p className="text-emerald-400 font-bold">Submission successful!</p>
            <p className="text-xs text-white/30 mt-2">Thank you for your feedback.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-semibold text-white/30 uppercase tracking-widest pl-1">
                Subject
              </label>
              <input
                type="text"
                placeholder={type === "feature" ? "e.g. Screen Sharing" : "e.g. Audio glitching"}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50 transition"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-semibold text-white/30 uppercase tracking-widest pl-1">
                Details
              </label>
              <textarea
                placeholder={type === "feature" ? "Explain your idea..." : "Describe what happened..."}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="w-full px-5 py-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder:text-white/20 focus:outline-none focus:border-indigo-500/50 transition resize-none"
                required
              />
            </div>

            {error && (
              <p className="text-[10px] text-red-400 font-bold uppercase tracking-wider pl-1 mt-1">
                ⚠️ {error}
              </p>
            )}

            <div className="flex gap-3">
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-4 bg-indigo-500 text-white rounded-2xl text-sm font-bold hover:bg-indigo-600 transition shadow-[0_4px_20px_rgba(99,102,241,0.25)] disabled:opacity-50"
              >
                {isSubmitting ? "Submitting..." : "Send Feedback"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-4 bg-white/5 text-white/60 rounded-2xl text-sm font-bold hover:bg-white/10 transition border border-white/5"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
