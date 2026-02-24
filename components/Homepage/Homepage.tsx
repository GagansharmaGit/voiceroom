"use client";
import { useRouter } from "next/navigation";
import { CustomCursor } from "../CustomCursor";
import { useMousePosition } from "@/hooks/useMouseTracker";
import { useEffect, useState, useRef } from "react";

// ─────────────────────────────────────────────────────────────
// MINIMAL <style> — matches the premium design tokens
// ─────────────────────────────────────────────────────────────
const GLOBAL_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600&display=swap');

  body { background: #000; overflow: hidden; font-family: 'Outfit', -apple-system, sans-serif; }

  @keyframes drift1 {
    0%,100% { transform: translate(0,0); }
    40%     { transform: translate(14px,-22px); }
    70%     { transform: translate(-8px,10px); }
  }
  @keyframes drift2 {
    0%,100% { transform: translate(0,0); }
    50%     { transform: translate(-20px,-18px); }
  }

  .anim-drift1          { animation: drift1 11s ease-in-out infinite; }
  .anim-drift2          { animation: drift2 14s ease-in-out infinite; }
  .anim-drift1-rev      { animation: drift1 18s ease-in-out infinite reverse; }

  /* Spotlight: radial gradient that follows cursor */
  .spotlight {
    background: radial-gradient(circle at center, rgba(255,255,255,0.065) 0%, rgba(180,140,255,0.03) 30%, transparent 65%);
    transition: left 0.07s ease-out, top 0.07s ease-out;
  }

  /* Film grain */
  .noise {
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
    background-size: 180px 180px;
  }

  /* Orb radial gradients */
  .orb-purple { background: radial-gradient(circle, rgba(110,70,240,0.09), transparent 70%); }
  .orb-white  { background: radial-gradient(circle, rgba(255,255,255,0.04), transparent 70%); }
  .orb-blue   { background: radial-gradient(circle, rgba(60,140,255,0.07),  transparent 70%); }

  /* Card surface spotlight (follows mouse via CSS vars) */
  .card-light {
    background: radial-gradient(260px circle at var(--mx, 50%) var(--my, 0%), rgba(255,255,255,0.055), transparent 70%);
  }

  /* Card border rim highlight */
  .card-rim {
    padding: 1px;
    background: radial-gradient(180px circle at var(--mx, 50%) var(--my, 0%), rgba(255,255,255,0.18), transparent 70%);
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
  }

  /* Heading gradient text */
  .heading-gradient {
    background: linear-gradient(160deg, rgba(255,255,255,0.95) 30%, rgba(255,255,255,0.42) 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  /* Custom cursor */
  .custom-cursor { mix-blend-mode: difference; }
`;

// ─────────────────────────────────────────────────────────────
// COMPONENT — BackgroundLayers
// ─────────────────────────────────────────────────────────────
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

// ─────────────────────────────────────────────────────────────
// PAGE — Homepage
// ─────────────────────────────────────────────────────────────
export default function Homepage() {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  
  const cardRef = useRef<HTMLDivElement>(null);
  const { mouse: globalMouse, cardMouse } = useMousePosition(cardRef);

  useEffect(() => {
    setMounted(true);
    // Check if user is already logged in
    const token = localStorage.getItem("authToken");
    if (token) {
      router.replace("/dashboard");
    } else {
      setCheckingAuth(false);
    }
  }, [router]);

  if (checkingAuth) return <div className="min-h-screen bg-[#050505]" />;

  const handleSignIn = () => {
    window.location.href = `${process.env.NEXT_PUBLIC_BACKEND_URL}/auth/google`;
  };

  return (
    <>
      <style>{GLOBAL_STYLES}</style>

      <CustomCursor mouse={globalMouse} />
      
      {/* Global Spotlight */}
      <div
        className="spotlight fixed pointer-events-none z-[1] w-[700px] h-[700px] rounded-full -translate-x-1/2 -translate-y-1/2"
        style={{ left: globalMouse.x, top: globalMouse.y }}
      />

      <div
        className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden"
        style={{ background: "#050505", cursor: "none" }}
      >
        <BackgroundLayers />

        {/* Top Header */}
        <header className="fixed top-0 left-0 w-full z-[100] px-12 py-8 flex items-center justify-between border-b border-white/5 bg-black/40 backdrop-blur-xl">
          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/20">
            Simple voice rooms for focused conversations
          </span>
          <button 
            onClick={handleSignIn}
            className="text-[11px] font-bold uppercase tracking-widest text-white/50 hover:text-white/90 transition-colors"
          >
            Sign in
          </button>
        </header>

        {/* Centered Hero Card */}
        <div
          ref={cardRef}
          className="relative z-10 overflow-hidden"
          style={{
            width: 420,
            padding: "54px 40px 48px",
            borderRadius: 24,
            background: "rgba(255,255,255,0.028)",
            border: "1px solid rgba(255,255,255,0.07)",
            boxShadow: "0 0 0 1px rgba(255,255,255,0.035) inset, 0 50px 100px rgba(0,0,0,0.95)",
            opacity: mounted ? 1 : 0,
            transform: mounted ? "translateY(0) scale(1)" : "translateY(20px) scale(0.98)",
            transition: "opacity 1s cubic-bezier(0.16,1,0.3,1), transform 1s cubic-bezier(0.16,1,0.3,1)",
            // @ts-ignore
            "--mx": `${cardMouse.x}px`,
            // @ts-ignore
            "--my": `${cardMouse.y}px`,
          } as React.CSSProperties}
        >
          {/* Light effects */}
          <div className="card-light absolute inset-0 pointer-events-none z-0" />
          <div className="card-rim absolute inset-0 pointer-events-none z-0" />

          <div className="relative z-[2]">
            {/* Wordmark */}
            <div className="flex items-center gap-2.5 mb-10">
              <div className="w-8 h-8 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1.7">
                  <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                  <line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
                </svg>
              </div>
              <span className="text-[12px] font-medium tracking-[0.05em] text-white/30">VoiceRoom</span>
            </div>

            {/* Title */}
            <h1 className="heading-gradient text-[32px] font-semibold leading-[1.1] mb-8 tracking-[-0.03em]">
              Drop into voice rooms,<br />with people who matter.
            </h1>

            {/* Description */}
            <div className="space-y-4 mb-10">
              <p className="text-[13px] leading-relaxed text-white/40 font-light">
                VoiceRoom is a minimal, always-ready space for quick standups, deep-work check-ins, and hanging out with your team—without the overhead of calendar invites.
              </p>
              <p className="text-[13px] leading-relaxed text-white/40 font-light">
                We use Google login so every room you create or join is tied to your Google account. No anonymous rooms, and no one can join without signing in first.
              </p>
            </div>

            {/* Main CTA */}
            <button
              onClick={handleSignIn}
              className="group relative w-full h-[54px] rounded-xl bg-white text-black text-sm font-bold flex items-center justify-center gap-3 transition-all hover:scale-[1.02] hover:shadow-[0_0_40px_rgba(255,255,255,0.15)] active:scale-[0.98]"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Sign in with Google to start
            </button>

            {/* Footer */}
            <p className="mt-8 text-[10px] text-center text-white/10 uppercase tracking-widest font-bold">
              Rooms can only be created or joined after Google login.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}