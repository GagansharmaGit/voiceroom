"use client";
import { useState, useEffect, useRef, useMemo } from "react";
import { useParams, useRouter, usePathname } from "next/navigation";
import React from "react";
import { useVoiceRoom } from "@/hooks/useVoiceRoom";
import { User } from "@/lib/userManager";
import { socket } from "@/lib/socket";
import ChatComponent from "@/components/Chat/ChatComponent";
import RecordingRequestModal from "@/components/RecordingRequestModal";
import { RequestRecordingAccess } from "@/components/RecordingAccess";
import WaveformVisualizer from "./WaveformVisualizer";
import { useGlobalTheme } from "@/lib/useGlobalTheme";
import { motion, AnimatePresence } from "framer-motion";

// ─────────────────────────────────────────────────────────────
// STYLES — same design tokens as Homepage, room-specific additions
// ─────────────────────────────────────────────────────────────
const THEME_COLORS: Record<string, string> = {
  default:  "rgba(180, 140, 255, 1)",
  midnight: "rgba(100, 100, 255, 1)",
  forest:   "rgba(34, 197, 94, 1)",
  sunset:   "rgba(249, 115, 22, 1)",
  crimson:  "rgba(239, 68, 68, 1)",
  minimal:  "rgba(200, 200, 200, 1)",
};

const ROOM_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600&display=swap');

  body { background: #000; overflow: hidden; font-family: 'Outfit', -apple-system, sans-serif; }

  /* Spotlight follows cursor */
  .spotlight {
    background: radial-gradient(circle at center, rgba(255,255,255,0.065) 0%, rgba(180,140,255,0.03) 30%, transparent 65%);
    transition: left 0.07s ease-out, top 0.07s ease-out;
  }

  /* Film grain */
  .noise {
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
    background-size: 180px 180px;
  }

  /* Custom cursor */
  .custom-cursor { mix-blend-mode: difference; }

  /* Live dot pulse */
  @keyframes live-pulse {
    0%,100% { box-shadow: 0 0 0 0 rgba(80,220,120,0.5); }
    50%     { box-shadow: 0 0 0 4px rgba(80,220,120,0); }
  }
  .live-dot { animation: live-pulse 2s ease-in-out infinite; }

  /* Speaking pulse rings */
  @keyframes speak-ring {
    0%   { transform: scale(1);    opacity: 0.7; }
    100% { transform: scale(1.55); opacity: 0;   }
  }
  .ring1 { animation: speak-ring 1.4s ease-out infinite; }
  .ring2 { animation: speak-ring 1.4s 0.35s ease-out infinite; }

  /* User tile spotlight (same card-light / card-rim trick as Homepage) */
  .tile-light {
    background: radial-gradient(circle at var(--tx,50%) var(--ty,0%), rgba(255,255,255,0.05), transparent 65%);
  }
  .tile-rim {
    padding: 1px;
    background: radial-gradient(130px circle at var(--tx,50%) var(--ty,0%), rgba(255,255,255,0.13), transparent 70%);
    -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
  }

  /* Control button states */
  .ctrl-mic-on  { background: rgba(255,255,255,0.88) !important; box-shadow: 0 2px 20px rgba(255,255,255,0.12) !important; }
  .ctrl-mic-on  svg { stroke: #000 !important; }
  .ctrl-mic-off { background: rgba(255,60,60,0.12) !important; border-color: rgba(255,60,60,0.25) !important; }
  .ctrl-mic-off svg { stroke: rgba(255,100,100,0.9) !important; }
  .ctrl-feat-on { background: rgba(255,255,255,0.08) !important; border-color: rgba(255,255,255,0.16) !important; }

  /* Tooltips via data-tip */
  .has-tip { position: relative; }
  .has-tip::after {
    content: attr(data-tip);
    position: absolute;
    bottom: calc(100% + 8px); left: 50%; transform: translateX(-50%);
    padding: 4px 8px;
    background: rgba(12,12,12,0.96); border: 1px solid rgba(255,255,255,0.08);
    border-radius: 6px; font-size: 10px; font-family: 'Outfit', sans-serif;
    color: rgba(255,255,255,0.45); white-space: nowrap;
    opacity: 0; pointer-events: none; transition: opacity 0.15s;
  }
  .has-tip:hover::after { opacity: 1; }

  /* Copy link success state */
  .copy-copied { color: rgba(80,220,120,0.85) !important; border-color: rgba(80,220,120,0.2) !important; background: rgba(80,220,120,0.06) !important; }

  /* Moving Orbs (synced with Homepage) */
  @keyframes drift1 {
    0%,100% { transform: translate3d(0, 0, 0); }
    33%     { transform: translate3d(2%, -3%, 0); }
    66%     { transform: translate3d(-1%, 2%, 0); }
  }
  @keyframes drift2 {
    0%,100% { transform: translate3d(0, 0, 0); }
    50%     { transform: translate3d(-3%, -2%, 0); }
  }
  @keyframes float {
    0%, 100% { transform: translate3d(0, 0, 0); opacity: 0.1; }
    50% { transform: translate3d(10px, -20px, 0); opacity: 0.35; }
  }
  @keyframes drift-slow {
    0% { transform: translate3d(0, 0, 0); }
    33% { transform: translate3d(2%, 1%, 0); }
    66% { transform: translate3d(-1%, 2%, 0); }
    100% { transform: translate3d(0, 0, 0); }
  }
  @keyframes twinkle {
    0%, 100% { opacity: 0.15; transform: scale(0.85) translateZ(0); }
    50% { opacity: 0.8; transform: scale(1.05) translateZ(0); }
  }
  @keyframes shooting-star {
    0% { transform: translate3d(0, 0, 0) rotate(-45deg); opacity: 0; }
    0.5% { opacity: 0.8; }
    4% { transform: translate3d(1200px, 1200px, 0) rotate(-45deg); opacity: 0; }
    100% { transform: translate3d(1200px, 1200px, 0) rotate(-45deg); opacity: 0; }
  }

  .anim-drift1 { animation: drift1 45s ease-in-out infinite; will-change: transform; }
  .anim-drift2 { animation: drift2 55s ease-in-out infinite; will-change: transform; }
  .anim-drift1-rev { animation: drift1 65s ease-in-out infinite reverse; will-change: transform; }
  .anim-float { animation: float 25s ease-in-out infinite; will-change: transform, opacity; }
  .anim-drift-slow { animation: drift-slow 90s linear infinite; will-change: transform; }
  .anim-twinkle { animation: twinkle var(--speed, 8s) ease-in-out infinite; will-change: transform, opacity; }
  .anim-shooting { animation: shooting-star 40s linear infinite; will-change: transform, opacity; }

  @keyframes float-up {
    0%   { transform: translateY(0) scale(1);   opacity: 1; }
    80%  { transform: translateY(-140px) scale(1.3); opacity: 0.7; }
    100% { transform: translateY(-180px) scale(0.8); opacity: 0; }
  }

  @keyframes poll-slide-up {
    from { transform: translateX(-50%) translateY(20px); opacity: 0; }
    to   { transform: translateX(-50%) translateY(0);    opacity: 1; }
  }

  .orb-purple { background: radial-gradient(circle, rgba(110,70,240,0.12), transparent 70%); }
  .orb-white  { background: radial-gradient(circle, rgba(255,255,255,0.06), transparent 70%); }
  .orb-blue   { background: radial-gradient(circle, rgba(60,140,255,0.09),  transparent 70%); }
`;

// ─────────────────────────────────────────────────────────────
// HOOK — useTimer  MM:SS elapsed since mount
// ─────────────────────────────────────────────────────────────
function useTimer() {
  const [s, setS] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setS((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

// ─────────────────────────────────────────────────────────────
// ICONS — zero external deps, all inline SVG
// ─────────────────────────────────────────────────────────────
const MicOnIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
    <line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
  </svg>
);
const MicOffIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <line x1="1" y1="1" x2="23" y2="23" />
    <path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6" />
    <path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23" />
    <line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
  </svg>
);


// ─────────────────────────────────────────────────────────────
// COMPONENT — CustomCursor  (zero re-renders — raw DOM ref)
// ─────────────────────────────────────────────────────────────
function CustomCursor() {
  const dotRef  = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const raf     = useRef<number>(0);
  const pos     = useRef({ x: 0, y: 0 });
  const ring    = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => { pos.current = { x: e.clientX, y: e.clientY }; };
    window.addEventListener("mousemove", onMove);

    const tick = () => {
      const { x, y } = pos.current;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate(${x}px, ${y}px)`;
      }
      // Ring lags behind slightly (lerp)
      ring.current.x += (x - ring.current.x) * 0.12;
      ring.current.y += (y - ring.current.y) * 0.12;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate(${ring.current.x}px, ${ring.current.y}px)`;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf.current); window.removeEventListener("mousemove", onMove); };
  }, []);

  return (
    <>
      {/* Small sharp dot — snaps to cursor exactly */}
      <div ref={dotRef} className="pointer-events-none fixed z-[9999]" style={{
        width: 6, height: 6,
        borderRadius: "50%",
        background: "rgba(255,255,255,0.95)",
        top: -3, left: -3,
        willChange: "transform",
      }} />
      {/* Larger ring — follows with lag */}
      <div ref={ringRef} className="pointer-events-none fixed z-[9998]" style={{
        width: 28, height: 28,
        borderRadius: "50%",
        border: "1px solid rgba(255,255,255,0.3)",
        top: -14, left: -14,
        willChange: "transform",
      }} />
    </>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPONENT — SpaceCanvas  (Canvas-based, 60fps, immune to React re-renders)
// ─────────────────────────────────────────────────────────────
const THEME_STAR_COLORS: Record<string, string[]> = {
  default:  ["#c4aaff", "#a78bfa", "#e8e8ff", "#ffffff", "#7dd3fc"],
  midnight: ["#93c5fd", "#60a5fa", "#e8e8ff", "#ffffff", "#a5f3fc"],
  forest:   ["#86efac", "#4ade80", "#e8e8ff", "#ffffff", "#d9f99d"],
  sunset:   ["#fbbf24", "#fb923c", "#e8e8ff", "#ffffff", "#fcd34d"],
  crimson:  ["#f87171", "#fb7185", "#e8e8ff", "#ffffff", "#fca5a5"],
  minimal:  [],
};

const THEME_NEBULA_COLORS: Record<string, [string, string, string]> = {
  default:  ["rgba(110,70,240,0.18)",  "rgba(60,140,255,0.12)",  "rgba(220,50,220,0.08)"],
  midnight: ["rgba(0,50,180,0.20)",    "rgba(75,0,130,0.15)",    "rgba(0,200,255,0.08)"],
  forest:   ["rgba(20,120,50,0.20)",   "rgba(60,160,30,0.12)",   "rgba(120,240,100,0.08)"],
  sunset:   ["rgba(220,80,0,0.18)",    "rgba(250,180,0,0.12)",   "rgba(255,100,30,0.08)"],
  crimson:  ["rgba(200,20,50,0.18)",   "rgba(255,60,80,0.12)",   "rgba(255,100,100,0.08)"],
  minimal:  ["rgba(0,0,0,0)",          "rgba(0,0,0,0)",          "rgba(0,0,0,0)"],
};

function BackgroundLayers({ theme = "default" }: { theme?: string }) {
  // Minimal theme — pure black, no canvas
  if (theme === "minimal") return null;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef    = useRef<number>(0);
  const themeRef  = useRef(theme);

  useEffect(() => { themeRef.current = theme; }, [theme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;

    // ── Resize canvas to fill viewport ──
    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // ── Star pool ──
    type Star = { x:number; y:number; r:number; speed:number; phase:number; phaseSpeed:number; colorIdx:number; layer:number; };
    const STAR_COUNT = 220;
    const stars: Star[] = Array.from({ length: STAR_COUNT }, () => ({
      x:          Math.random() * window.innerWidth,
      y:          Math.random() * window.innerHeight,
      r:          Math.random() * 1.2 + 0.2,
      speed:      Math.random() * 0.025 + 0.005,     // very slow downward drift
      phase:      Math.random() * Math.PI * 2,
      phaseSpeed: Math.random() * 0.04 + 0.015,    // twinkle speed (visible at 60fps)
      colorIdx:   Math.floor(Math.random() * 5),
      layer:      Math.random() < 0.15 ? 2 : Math.random() < 0.4 ? 1 : 0,  // parallax layers
    }));

    // ── Shooting star state ──
    type Shoot = { x:number; y:number; dx:number; dy:number; len:number; opacity:number; active:boolean; next:number; };
    const shoot: Shoot = { x:0, y:0, dx:0, dy:0, len:0, opacity:0, active:false, next: Date.now() + 8000 + Math.random() * 10000 };

    const spawnShoot = () => {
      const angle = (Math.random() * 20 + 20) * Math.PI / 180;
      shoot.x       = Math.random() * canvas.width * 0.7;
      shoot.y       = Math.random() * canvas.height * 0.4;
      shoot.dx      = Math.cos(angle) * 6;
      shoot.dy      = Math.sin(angle) * 6;
      shoot.len     = Math.random() * 80 + 60;
      shoot.opacity = 0.9;
      shoot.active  = true;
    };

    // ── Stats for nebula drift ──
    let t = 0;

    const draw = () => {
      const W = canvas.width, H = canvas.height;
      const colors = THEME_STAR_COLORS[themeRef.current] || THEME_STAR_COLORS.default;
      const nebula  = THEME_NEBULA_COLORS[themeRef.current] || THEME_NEBULA_COLORS.default;
      // Derive planet accent from first nebula color (changes with theme)
      const p1Accent = nebula[0].replace(/,\s*[\d.]+\)/, ", 1)"); // full opacity version
      const p1Mid    = nebula[1].replace(/,\s*[\d.]+\)/, ", 0.85)");
      const p1Dark   = nebula[2].replace(/,\s*[\d.]+\)/, ", 0.9)");
      const ringCol  = (colors[0] || "#a78bfa") + "80";

      // Clear
      ctx.clearRect(0, 0, W, H);

      t += 0.0005;

      // ── Nebula blobs (three large, softly drifting radial glows) ──
      const drawNebula = (cx: number, cy: number, r: number, color: string) => {
        const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grd.addColorStop(0, color);
        grd.addColorStop(1, "transparent");
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      };
      drawNebula(W * 0.1  + Math.sin(t * 0.7) * W * 0.03, H * 0.15 + Math.cos(t * 0.5) * H * 0.04, W * 0.6, nebula[0]);
      drawNebula(W * 0.85 + Math.cos(t * 0.6) * W * 0.03, H * 0.8  + Math.sin(t * 0.4) * H * 0.04, W * 0.5, nebula[1]);
      drawNebula(W * 0.5  + Math.sin(t * 0.4) * W * 0.02, H * 0.5  + Math.cos(t * 0.6) * H * 0.03, W * 0.4, nebula[2]);

      // ── Moon (top-right, crescent shadow, soft glow) ──
      const moonX = W * 0.88, moonY = H * 0.12, moonR = Math.min(W, H) * 0.062;
      // Outer glow
      const moonGlow = ctx.createRadialGradient(moonX, moonY, moonR * 0.7, moonX, moonY, moonR * 2.2);
      moonGlow.addColorStop(0, "rgba(220,220,180,0.12)");
      moonGlow.addColorStop(1, "transparent");
      ctx.beginPath(); ctx.arc(moonX, moonY, moonR * 2.2, 0, Math.PI * 2);
      ctx.fillStyle = moonGlow; ctx.fill();
      // Moon surface
      const moonSurf = ctx.createRadialGradient(moonX - moonR * 0.25, moonY - moonR * 0.25, 0, moonX, moonY, moonR);
      moonSurf.addColorStop(0, "#e8e4d4");
      moonSurf.addColorStop(0.5, "#c8c2a8");
      moonSurf.addColorStop(1, "#908a72");
      ctx.beginPath(); ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
      ctx.fillStyle = moonSurf; ctx.fill();
      // Craters
      const craters = [[0.3, -0.2, 0.12], [-0.2, 0.35, 0.09], [0.5, 0.3, 0.07], [-0.4, -0.1, 0.06], [0.1, 0.55, 0.05]];
      for (const [cx2, cy2, cr] of craters) {
        const crX = moonX + cx2 * moonR, crY = moonY + cy2 * moonR, crR = cr * moonR;
        ctx.beginPath(); ctx.arc(crX, crY, crR, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(100,95,78,0.4)"; ctx.fill();
        ctx.beginPath(); ctx.arc(crX - crR * 0.2, crY - crR * 0.2, crR * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,255,220,0.15)"; ctx.fill();
      }
      // Terminator shadow (crescent)
      ctx.save();
      ctx.beginPath(); ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
      ctx.clip();
      const shadow = ctx.createRadialGradient(moonX + moonR * 0.3, moonY, 0, moonX + moonR * 0.3, moonY, moonR * 1.2);
      shadow.addColorStop(0, "transparent");
      shadow.addColorStop(0.55, "transparent");
      shadow.addColorStop(1, "rgba(10,8,25,0.82)");
      ctx.fillStyle = shadow; ctx.fillRect(moonX - moonR, moonY - moonR, moonR * 2, moonR * 2);
      ctx.restore();

      // ── Planet 1 — large gas giant (bottom-left, with ring) ──
      const p1x = W * 0.10, p1y = H * 0.78, p1r = Math.min(W, H) * 0.09;
      // Atmosphere glow
      const p1Glow = ctx.createRadialGradient(p1x, p1y, p1r * 0.8, p1x, p1y, p1r * 2.0);
      p1Glow.addColorStop(0, "rgba(100,60,200,0.08)");
      p1Glow.addColorStop(1, "transparent");
      ctx.beginPath(); ctx.arc(p1x, p1y, p1r * 2.0, 0, Math.PI * 2);
      ctx.fillStyle = p1Glow; ctx.fill();
      // Ring (behind planet) — draw as ellipse
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(p1x, p1y, p1r * 2.2, p1r * 0.45, -0.3, 0, Math.PI * 2);
      const ringGrad = ctx.createLinearGradient(p1x - p1r * 2.2, p1y, p1x + p1r * 2.2, p1y);
      ringGrad.addColorStop(0, "transparent");
      ringGrad.addColorStop(0.2, ringCol);
      ringGrad.addColorStop(0.5, (colors[0] || "#c4aaff") + "4D");
      ringGrad.addColorStop(0.8, ringCol);
      ringGrad.addColorStop(1, "transparent");
      ctx.strokeStyle = ringGrad; ctx.lineWidth = p1r * 0.22; ctx.stroke();
      ctx.restore();
      // Planet body
      const p1Surf = ctx.createRadialGradient(p1x - p1r * 0.3, p1y - p1r * 0.3, 0, p1x, p1y, p1r);
      p1Surf.addColorStop(0, colors[0] || "#a78bfa");
      p1Surf.addColorStop(0.4, p1Mid);
      p1Surf.addColorStop(0.8, p1Dark);
      p1Surf.addColorStop(1, "#0a0514");
      ctx.beginPath(); ctx.arc(p1x, p1y, p1r, 0, Math.PI * 2);
      ctx.fillStyle = p1Surf; ctx.fill();
      // Cloud bands
      ctx.save();
      ctx.beginPath(); ctx.arc(p1x, p1y, p1r, 0, Math.PI * 2); ctx.clip();
      for (const [by, bh, ba] of [[-0.15, 0.1, 0.07], [0.1, 0.08, 0.05], [0.35, 0.06, 0.04]] as [number,number,number][]) {
        ctx.fillStyle = (colors[1] ? colors[1] + "33" : "rgba(200,180,255,0.07)");
        ctx.fillRect(p1x - p1r, p1y + by * p1r * 2, p1r * 2, bh * p1r * 2);
      }
      ctx.restore();

      // ── Planet 2 — small ice planet (mid-right edge) ──
      const p2x = W * 0.96, p2y = H * 0.45, p2r = Math.min(W, H) * 0.045;
      const p2Glow = ctx.createRadialGradient(p2x, p2y, p2r * 0.7, p2x, p2y, p2r * 1.8);
      p2Glow.addColorStop(0, "rgba(60,180,255,0.10)");
      p2Glow.addColorStop(1, "transparent");
      ctx.beginPath(); ctx.arc(p2x, p2y, p2r * 1.8, 0, Math.PI * 2);
      ctx.fillStyle = p2Glow; ctx.fill();
      const p2Surf = ctx.createRadialGradient(p2x - p2r * 0.3, p2y - p2r * 0.3, 0, p2x, p2y, p2r);
      p2Surf.addColorStop(0, "#bae6fd");
      p2Surf.addColorStop(0.5, "#38bdf8");
      p2Surf.addColorStop(1, "#0c4a6e");
      ctx.beginPath(); ctx.arc(p2x, p2y, p2r, 0, Math.PI * 2);
      ctx.fillStyle = p2Surf; ctx.fill();
      // Ice cap highlight
      ctx.save();
      ctx.beginPath(); ctx.arc(p2x, p2y, p2r, 0, Math.PI * 2); ctx.clip();
      const iceCap = ctx.createRadialGradient(p2x - p2r * 0.2, p2y - p2r * 0.35, 0, p2x, p2y - p2r * 0.1, p2r * 0.6);
      iceCap.addColorStop(0, "rgba(255,255,255,0.55)");
      iceCap.addColorStop(1, "transparent");
      ctx.fillStyle = iceCap; ctx.fillRect(p2x - p2r, p2y - p2r, p2r * 2, p2r * 2);
      ctx.restore();

      for (const s of stars) {
        const layerSpeed = s.layer === 2 ? 1.8 : s.layer === 1 ? 1.0 : 0.4;
        s.y += s.speed * layerSpeed;
        if (s.y > H + 2) { s.y = -2; s.x = Math.random() * W; }
        s.phase += s.phaseSpeed;
        const tw = (Math.sin(s.phase) + 1) / 2;          // 0..1 smooth
        const alpha = 0.15 + 0.85 * tw;                  // dims to 15%, brightens to 100%
        const radius = s.r * (0.85 + 0.35 * tw);         // pulsing size
        // Glow halo when near peak brightness
        if (tw > 0.6) {
          const glowR = radius * 6 * tw;
          const g2 = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, glowR);
          g2.addColorStop(0, colors[s.colorIdx] + "cc");
          g2.addColorStop(1, "transparent");
          ctx.beginPath(); ctx.arc(s.x, s.y, glowR, 0, Math.PI * 2);
          ctx.fillStyle = g2;
          ctx.globalAlpha = (tw - 0.6) * 0.7;
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.globalAlpha = alpha;
        ctx.fillStyle   = colors[s.colorIdx];
        ctx.beginPath(); ctx.arc(s.x, s.y, radius, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }

      // ── Shooting star ──
      if (!shoot.active && Date.now() > shoot.next) spawnShoot();
      if (shoot.active) {
        shoot.opacity -= 0.012;
        if (shoot.opacity <= 0) {
          shoot.active = false;
          shoot.next = Date.now() + 12000 + Math.random() * 18000;
        } else {
          ctx.save();
          ctx.globalAlpha = shoot.opacity;
          const grad = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.dx * shoot.len / 6, shoot.y - shoot.dy * shoot.len / 6);
          grad.addColorStop(0, "rgba(255,255,255,0.9)");
          grad.addColorStop(1, "rgba(255,255,255,0)");
          ctx.strokeStyle = grad;
          ctx.lineWidth   = 1.5;
          ctx.beginPath();
          ctx.moveTo(shoot.x, shoot.y);
          ctx.lineTo(shoot.x - shoot.dx * shoot.len / 6, shoot.y - shoot.dy * shoot.len / 6);
          ctx.stroke();
          ctx.restore();
          shoot.x += shoot.dx;
          shoot.y += shoot.dy;
        }
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, []); // empty deps — runs ONCE, theme read from ref

  const orbColors = THEME_NEBULA_COLORS[theme] || THEME_NEBULA_COLORS.default;

  return (
    <>
      {/* Canvas renders stars, twinkling, shooting stars */}
      <canvas ref={canvasRef} className="fixed inset-0 z-0 pointer-events-none" />
      {/* Grain overlay */}
      <div className="noise fixed inset-0 z-[2] pointer-events-none opacity-[0.04]" />
    </>
  );
}


// ─────────────────────────────────────────────────────────────
// COMPONENT — TopBar
// ─────────────────────────────────────────────────────────────
function TopBar({ 
  roomId, 
  mounted, 
  onLeave,
  currentTheme,
  onThemeChange,
  activeSpeakerAnalyser,
  themeColor,
  waitlistCount,
  onToggleStats,
  statsOpen,
}: { 
  roomId: string; 
  mounted: boolean; 
  onLeave: () => void;
  currentTheme: string;
  onThemeChange: (theme: string) => void;
  activeSpeakerAnalyser: any;
  themeColor: string;
  waitlistCount?: number;
  onToggleStats: () => void;
  statsOpen: boolean;
}) {
  const elapsed = useTimer();
  const [copied, setCopied] = useState(false);

  const handleShareRoom = () => {
    const shareText = `Join my room: ${roomId}\nJoin at: ${typeof window !== "undefined" ? window.location.origin : ""}/`;
    navigator.clipboard.writeText(shareText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="relative z-10 flex items-center justify-between px-7 py-5 shrink-0"
      style={{
        borderBottom: "1px solid rgba(255,255,255,0.055)",
        opacity: mounted ? 1 : 0,
        transform: mounted ? "translateY(0)" : "translateY(-10px)",
        transition: "opacity 0.6s cubic-bezier(0.16,1,0.3,1), transform 0.6s cubic-bezier(0.16,1,0.3,1)",
      }}
    >
      {/* Left — wordmark */}
      <div className="flex items-center gap-[10px]">
        <div
          className="w-[30px] h-[30px] rounded-[8px] grid place-items-center shrink-0"
          style={{ background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.09)" }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
          </svg>
        </div>
        <div className="flex flex-col">
          <span className="text-xs font-medium tracking-[0.4px]" style={{ color: "rgba(255,255,255,0.28)" }}>
            VoiceRoom
          </span>
          {waitlistCount && waitlistCount > 0 ? (
            <span className="text-[10px] font-bold text-blue-400 animate-pulse">
              {waitlistCount} REQUEST{waitlistCount > 1 ? 'S' : ''} PENDING
            </span>
          ) : null}
        </div>
      </div>

      {/* Center — live room pill & Visualizer */}
      <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-4">
        <div
          className="flex items-center gap-[6px] px-3 py-[5px] rounded-full"
          style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
        >
          <div
            className="live-dot w-[6px] h-[6px] rounded-full shrink-0"
            style={{ background: "rgba(80,220,120,0.9)", boxShadow: "0 0 8px rgba(80,220,120,0.6)" }}
          />
          <span className="text-xs font-medium tracking-[0.3px]" style={{ color: "rgba(255,255,255,0.55)" }}>
            {roomId}
          </span>
        </div>

        <div className="flex items-center px-1 shrink-0 h-10">
          <WaveformVisualizer 
            analyser={activeSpeakerAnalyser} 
            isActive={!!activeSpeakerAnalyser} 
            color={themeColor} 
          />
        </div>
      </div>

      {/* Right — Theme Picker + timer + share + leave */}
      <div className="flex items-center gap-5">
        {/* Room Theme Picker — named pills */}
        <div className="flex items-center gap-1 p-1 rounded-xl" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}>
          {([
            { id: "default",  color: "#B48CFF", label: "Purple" },
            { id: "midnight", color: "#6464FF", label: "Midnight" },
            { id: "forest",   color: "#22C55E", label: "Forest" },
            { id: "sunset",   color: "#F97316", label: "Sunset" },
            { id: "crimson",  color: "#EF4444", label: "Crimson" },
            { id: "minimal",  color: "#555555", label: "Minimal" },
          ] as const).map((t) => {
            const active = currentTheme === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onThemeChange(t.id)}
                title={t.label}
                className="flex items-center gap-1 px-2 h-6 rounded-lg text-[10px] font-semibold transition-all duration-200"
                style={{
                  background: active ? "rgba(255,255,255,0.10)" : "transparent",
                  color: active ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.35)",
                  border: active ? `1px solid ${t.color}55` : "1px solid transparent",
                }}
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: t.color, boxShadow: active ? `0 0 6px ${t.color}` : "none" }} />
                {t.label}
              </button>
            );
          })}
        </div>

        <span className="text-xs tabular-nums tracking-[0.5px]" style={{ color: "rgba(255,255,255,0.25)" }}>
          {elapsed}
        </span>
        
        {/* Share button */}
        <button
          onClick={handleShareRoom}
          title="Share room"
          className={`px-[12px] py-[6px] rounded-[8px] text-xs font-medium transition-all duration-200 has-tip ${copied ? "copy-copied" : ""}`}
          data-tip={copied ? "Copied!" : "Share room"}
          style={{
            background: copied ? "rgba(80,220,120,0.06)" : "rgba(255,255,255,0.04)",
            border: `1px solid ${copied ? "rgba(80,220,120,0.2)" : "rgba(255,255,255,0.08)"}`,
            color: copied ? "rgba(80,220,120,0.85)" : "rgba(255,255,255,0.5)",
            fontFamily: "inherit",
            cursor: "pointer",
          }}
          onMouseEnter={(e) => {
            if (!copied) {
              e.currentTarget.style.background = "rgba(255,255,255,0.08)";
              e.currentTarget.style.color = "rgba(255,255,255,0.7)";
            }
          }}
          onMouseLeave={(e) => {
            if (!copied) {
              e.currentTarget.style.background = "rgba(255,255,255,0.04)";
              e.currentTarget.style.color = "rgba(255,255,255,0.5)";
            }
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "inline" }}>
            <path d="M22 2l-7 20-4-9-9-4 20-7z" />
          </svg>
        </button>

        {/* Network Intelligence Button */}
        <button
          onClick={onToggleStats}
          title="Network Stats"
          className="px-[12px] py-[6px] rounded-[8px] text-xs font-medium transition-all duration-200 flex items-center gap-2"
          style={{
            background: statsOpen ? "rgba(139, 92, 246, 0.12)" : "rgba(255,255,255,0.04)",
            border: `1px solid ${statsOpen ? "rgba(139, 92, 246, 0.3)" : "rgba(255,255,255,0.08)"}`,
            color: statsOpen ? "rgba(167, 139, 250, 1)" : "rgba(255,255,255,0.5)",
            fontFamily: "inherit",
          }}
        >
          <div className={`w-1.5 h-1.5 rounded-full ${statsOpen ? 'bg-violet-400 animate-pulse shadow-glow' : 'bg-white/20'}`} />
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
          </svg>
        </button>

        <button
          onClick={onLeave}
          className="px-[14px] py-[6px] rounded-[8px] text-xs font-medium transition-all duration-200"
          style={{
            background: "rgba(255,60,60,0.08)",
            border: "1px solid rgba(255,60,60,0.18)",
            color: "rgba(255,100,100,0.8)",
            fontFamily: "inherit",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,60,60,0.15)"; e.currentTarget.style.color = "rgba(255,130,130,1)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(255,60,60,0.08)"; e.currentTarget.style.color = "rgba(255,100,100,0.8)"; }}
        >
          Leave
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPONENT — UserTile (glass card per participant)
// Same card-light + card-rim trick as Homepage GlassCard,
// applied per-tile so each one reacts to mouse independently.
// ─────────────────────────────────────────────────────────────
function UserTile({ 
  user, 
  isOwner, 
  canModerate,
  onMute,
  onRemove,
  onLowerHand
}: { 
  user: User; 
  isOwner: boolean;
  canModerate: boolean;
  onMute: (id: string) => void;
  onRemove: (id: string) => void;
  onLowerHand: (id: string) => void;
}) {
  const tileRef = useRef<HTMLDivElement>(null);
  const [tileMouse, setTileMouse] = useState({ x: 0, y: 0 });
  const initial = user.name.charAt(0).toUpperCase();

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = tileRef.current?.getBoundingClientRect();
    if (rect) setTileMouse({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={tileRef}
      onMouseMove={handleMouseMove}
      className="relative flex flex-col items-center gap-[10px] overflow-hidden group"
      style={{
        width: 110,
        padding: "20px 12px 16px",
        borderRadius: 18,
        background: "rgba(255,255,255,0.028)",
        border: user.isSpeaking
          ? "1px solid rgba(80,220,120,0.4)"
          : user.isSelf
          ? "1px solid rgba(255,255,255,0.12)"
          : "1px solid rgba(255,255,255,0.07)",
        boxShadow: user.isSpeaking
          ? "0 0 0 1px rgba(80,220,120,0.08) inset, 0 8px 32px rgba(0,0,0,0.6), 0 0 24px rgba(80,220,120,0.07)"
          : "0 0 0 1px rgba(255,255,255,0.03) inset, 0 8px 32px rgba(0,0,0,0.6)",
        transition: "border-color 0.3s, box-shadow 0.3s",
        // @ts-expect-error — CSS custom properties
        "--tx": `${tileMouse.x}px`,
        "--ty": `${tileMouse.y}px`,
      }}
    >
      {/* Surface spotlight + border rim reacting to mouse */}
      <div className="tile-light absolute inset-0 pointer-events-none z-0 rounded-[18px]" />
      <div className="tile-rim absolute inset-0 pointer-events-none z-0 rounded-[18px]" />

      {/* Avatar with optional speaking rings */}
      <div className="relative z-[1]">
        {user.isSpeaking && (
          <React.Fragment>
            <div className="ring1 absolute inset-[-6px] rounded-full pointer-events-none" style={{ border: "1.5px solid rgba(80,220,120,0.45)" }} />
            <div className="ring2 absolute inset-[-12px] rounded-full pointer-events-none" style={{ border: "1px solid rgba(80,220,120,0.2)", animationDelay: "0.2s" }} />
          </React.Fragment>
        )}

        <div
          className="w-[52px] h-[52px] rounded-full grid place-items-center text-[19px] font-semibold select-none relative z-[1]"
          style={{
            background: "rgba(255,255,255,0.07)",
            border: user.isSpeaking ? "1px solid rgba(80,220,120,0.5)" : "1px solid rgba(255,255,255,0.1)",
            color: "rgba(255,255,255,0.75)",
            transition: "border-color 0.3s",
          }}
        >
          {initial}
        </div>

        {/* Owner badge */}
        {isOwner && (
          <div
            className="absolute -top-[4px] -left-[4px] w-[20px] h-[20px] rounded-full grid place-items-center text-[10px] z-[2]"
            style={{ background: "#FFD700", border: "1.5px solid rgba(0,0,0,0.8)", boxShadow: "0 2px 8px rgba(255,215,0,0.4)" }}
            title="Room Owner"
          >
            ⭐
          </div>
        )}

        {/* Self indicator */}
        {user.isSelf && (
          <div
            className="absolute -top-[2px] -left-[2px] px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-tighter backdrop-blur-md z-[2]"
            style={{ background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.2)", color: "rgba(255,255,255,0.8)" }}
          >
            you
          </div>
        )}
        {/* Mute badge */}
        {user.isMuted && (
          <div
            className="absolute -top-[2px] right-[2px] w-[18px] h-[18px] rounded-full grid place-items-center text-[10px] z-[2]"
            style={{ background: "rgba(255,60,60,0.9)", border: "1px solid rgba(255,200,200,0.3)" }}
          >
            🔇
          </div>
        )}
        {/* Hand raised badge */}
        {user.handRaised && (
          <div
            className="absolute -top-[2px] -right-[2px] w-[18px] h-[18px] rounded-full grid place-items-center text-[10px] z-[2]"
            style={{ background: "rgba(255,180,0,0.9)", border: "1px solid rgba(255,200,50,0.5)" }}
          >
            ✋
          </div>
        )}
      </div>

      {/* Name */}
      <div className="flex flex-col items-center">
        <span
          className="relative z-[1] text-[11.5px] font-medium text-center tracking-[0.1px] max-w-[90px] truncate"
          style={{ color: user.isSelf ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.7)" }}
        >
          {user.name}
        </span>
        {isOwner && (
          <span className="text-[8px] uppercase tracking-widest font-bold text-[#FFD700] mt-0.5 opacity-80">Owner</span>
        )}
      </div>

      {/* Moderation Controls Overlay — visible on hover if canModerate */}
      {canModerate && !user.isSelf && (
        <div className="absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 bg-black/60 backdrop-blur-[2px]">
          <button
            onClick={() => onMute(user.id)}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center text-xs border border-white/10"
            title="Mute Participant"
          >
            🔇
          </button>
          <button
            onClick={() => onRemove(user.id)}
            className="w-8 h-8 rounded-full bg-red-500/20 hover:bg-red-500/40 grid place-items-center text-xs border border-red-500/20 text-red-400"
            title="Remove Participant"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPONENT — UsersGrid
// ─────────────────────────────────────────────────────────────
function UsersGrid({ 
  users, 
  mounted, 
  ownerId, 
  canModerate,
  onMute,
  onRemove,
  onLowerHand
}: { 
  users: User[]; 
  mounted: boolean; 
  ownerId?: string | null;
  canModerate: boolean;
  onMute: (id: string) => void;
  onRemove: (id: string) => void;
  onLowerHand: (id: string) => void;
}) {
  return (
    <div
      className="flex flex-wrap gap-[14px] justify-center max-w-[600px]"
      style={{
        opacity: mounted ? 1 : 0,
        transform: mounted ? "translateY(0)" : "translateY(20px)",
        transition: "opacity 0.7s 0.1s cubic-bezier(0.16,1,0.3,1), transform 0.7s 0.1s cubic-bezier(0.16,1,0.3,1)",
      }}
    >
      {users.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-sm font-medium mb-1" style={{ color: "rgba(255,255,255,0.3)" }}>Room is empty</p>
          <p className="text-xs font-light tracking-[0.2px]" style={{ color: "rgba(255,255,255,0.15)" }}>
            Share the link below to invite others
          </p>
        </div>
      ) : (
        users.map((user) => (
          <UserTile 
            key={user.id} 
            user={user} 
            isOwner={user.userId === ownerId} 
            canModerate={canModerate}
            onMute={onMute}
            onRemove={onRemove}
            onLowerHand={onLowerHand}
          />
        ))
      )}
    </div>
  );
}

// COMPONENT — ControlsBar (floating dock)
// ─────────────────────────────────────────────────────────────
function ControlsBar({
  isMuted,
  onToggleMute,
  mounted,
  chatOpen,
  onToggleChat,
  handRaised,
  onToggleHand,
  isHost,
  isOwner,
  isLocked,
  onToggleLock,
  participantsOpen,
  onToggleParticipants,
  pollOpen,
  onTogglePoll,
  userName,
  currentUserEmail,
  isRecording,
  onToggleRecording,
  isPrivate,
  onTogglePrivacy,
  waitlistCount,
}: {
  isMuted: boolean;
  onToggleMute: () => void;
  mounted: boolean;
  chatOpen: boolean;
  onToggleChat: () => void;
  handRaised: boolean;
  onToggleHand: () => void;
  isHost: boolean;
  isOwner: boolean;
  isLocked: boolean;
  onToggleLock: () => void;
  isPrivate: boolean;
  onTogglePrivacy: (isPrivate: boolean) => void;
  participantsOpen: boolean;
  onToggleParticipants: () => void;
  pollOpen: boolean;
  onTogglePoll: () => void;
  userName: string;
  currentUserEmail: string | null;
  isRecording: boolean;
  onToggleRecording: () => void;
  waitlistCount?: number;
}) {
  const router = useRouter();
  const params = useParams();
  const roomId = params.roomId as string;

  const handleLogout = () => {
    // Clear auth tokens from localStorage
    localStorage.removeItem("authToken");
    localStorage.removeItem("userId");
    
    // Redirect to login page
    router.push("/auth");
  };

  const baseStyle = {
    width: 48, height: 48,
    borderRadius: 14,
    background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.08)",
    display: "grid" as const, placeItems: "center",
    cursor: "pointer",
    transition: "all 0.2s cubic-bezier(0.16,1,0.3,1)",
    fontFamily: "inherit",
  };

  const hoverIn = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.style.background = "rgba(255,255,255,0.08)";
    e.currentTarget.style.transform = "translateY(-1px)";
  };
  const hoverOut = (e: React.MouseEvent<HTMLButtonElement>, active = false) => {
    e.currentTarget.style.background = active ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.04)";
    e.currentTarget.style.transform = "translateY(0)";
  };

  return (
    <div className="relative">

      <div
        className="flex items-center gap-[10px] px-5 py-[14px] rounded-[22px]"
        style={{
          background: "rgba(255,255,255,0.025)",
          border: "1px solid rgba(255,255,255,0.07)",
          boxShadow: "0 0 0 1px rgba(255,255,255,0.03) inset, 0 20px 40px rgba(0,0,0,0.7)",
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateY(0)" : "translateY(14px)",
          transition: "opacity 0.7s 0.2s cubic-bezier(0.16,1,0.3,1), transform 0.7s 0.2s cubic-bezier(0.16,1,0.3,1)",
        }}
      >
        <div className="relative group">
          <button
            className={`has-tip transition-all duration-300 ${isMuted ? "ctrl-mic-off" : "ctrl-mic-on"}`}
            style={{
              ...baseStyle,
              transform: isMuted ? "scale(1.05)" : "scale(1)",
            }}
            onClick={onToggleMute}
            data-tip={isMuted ? "Unmute" : "Mute"}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateY(-2px) scale(1.08)";
              if (!isMuted) e.currentTarget.style.background = "#fff";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = isMuted ? "scale(1.05)" : "scale(1)";
              if (!isMuted) e.currentTarget.style.background = "rgba(255,255,255,0.95)";
            }}
          >
            <div style={{ display: "grid", placeItems: "center" }}>
              {isMuted ? <MicOffIcon /> : <MicOnIcon />}
            </div>
          </button>
        </div>

        <div className="w-px h-7 shrink-0" style={{ background: "rgba(255,255,255,0.08)" }} />

        {/* ── User Info display ── */}
        <div className="flex flex-col items-center gap-1 px-4 py-2.5 rounded-2xl border border-white/5 bg-white/[0.03] min-w-[100px]">
          <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center text-lg font-bold border border-blue-500/20">
            {(userName || "U").charAt(0).toUpperCase()}
          </div>
          <div className="flex flex-col items-center">
            <span className="text-sm font-bold text-white/90 leading-none truncate max-w-[120px]">{userName}</span>
            <span className="text-[10px] text-green-400 font-medium uppercase tracking-widest mt-1 opacity-80">Logged in</span>
          </div>
        </div>

        <div className="w-px h-7 shrink-0" style={{ background: "rgba(255,255,255,0.08)" }} />


        {/* ── Raise hand ── */}
        <button
          title="Raise hand"
          className={`has-tip ${handRaised ? "ctrl-feat-on" : ""}`}
          style={{
            ...baseStyle,
            background: handRaised ? "rgba(255, 170, 0, 0.15)" : "rgba(255,255,255,0.04)",
            borderColor: handRaised ? "rgba(255, 170, 0, 0.4)" : "rgba(255,255,255,0.08)",
            boxShadow: handRaised ? "0 0 15px rgba(255, 170, 0, 0.25)" : "none",
          }}
          onClick={onToggleHand}
          data-tip={handRaised ? "Lower hand" : "Raise hand"}
          onMouseEnter={hoverIn}
          onMouseLeave={(e) => hoverOut(e, handRaised)}
        >
          <span className="text-lg" style={{ filter: handRaised ? "drop-shadow(0 0 4px rgba(255,170,0,0.6))" : "none" }}>✋</span>
        </button>

        {isOwner && (
          <>
            <div className="w-px h-7 shrink-0" style={{ background: "rgba(255,255,255,0.08)" }} />
            <button
              title={isLocked ? "Unlock room" : "Lock room"}
              className={`has-tip ${isLocked ? "ctrl-feat-on" : ""}`}
              style={baseStyle}
              onClick={onToggleLock}
              data-tip={isLocked ? "Unlock room" : "Lock room"}
              onMouseEnter={hoverIn}
              onMouseLeave={(e) => hoverOut(e, isLocked)}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.7">
                {isLocked ? (
                  <React.Fragment>
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </React.Fragment>
                ) : (
                  <React.Fragment>
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 9.9-1" />
                  </React.Fragment>
                )}
              </svg>
            </button>
          </>
        )}

        {isOwner && (
          <>
            <div className="w-px h-7 shrink-0" style={{ background: "rgba(255,255,255,0.08)" }} />
            {/* ── Record ── */}
            <button
              title={isRecording ? "Stop recording" : "Start recording"}
              className={`has-tip ${isRecording ? "ctrl-feat-on" : ""}`}
              style={{
                ...baseStyle,
                background: isRecording ? "rgba(220, 20, 20, 0.15)" : "rgba(255,255,255,0.04)",
                borderColor: isRecording ? "rgba(220, 20, 20, 0.4)" : "rgba(255,255,255,0.08)",
                boxShadow: isRecording ? "0 0 15px rgba(220, 20, 20, 0.25)" : "none",
              }}
              onClick={onToggleRecording}
              data-tip={isRecording ? "Stop recording" : "Start recording"}
              onMouseEnter={hoverIn}
              onMouseLeave={(e) => hoverOut(e, isRecording)}
            >
              <div className={`w-3 h-3 rounded-full ${isRecording ? 'bg-red-500 animate-pulse' : 'bg-red-500/40'}`} style={{ border: "1px solid rgba(255,255,255,0.1)" }} />
            </button>
          </>
        )}

        <div className="w-px h-7 shrink-0" style={{ background: "rgba(255,255,255,0.08)" }} />

        {/* ── Participants list ── */}
        <button
          title="Participants"
          className={`has-tip relative ${participantsOpen ? "ctrl-feat-on" : ""}`}
          style={baseStyle}
          onClick={onToggleParticipants}
          data-tip="Participants"
          onMouseEnter={hoverIn}
          onMouseLeave={(e) => hoverOut(e, participantsOpen)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          {waitlistCount && waitlistCount > 0 ? (
            <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-blue-500 text-[10px] font-bold text-white flex items-center justify-center border-2 border-[#050505] shadow-lg animate-bounce">
              {waitlistCount}
            </div>
          ) : null}
        </button>

        {/* ── Poll button — visible to all (participants can vote) ── */}
        <button
          title="Live Poll"
          className={`has-tip relative ${pollOpen ? "ctrl-feat-on" : ""}`}
          style={{
            ...baseStyle,
            background: pollOpen ? "rgba(99,102,241,0.2)" : "rgba(255,255,255,0.04)",
            borderColor: pollOpen ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.08)",
            boxShadow: pollOpen ? "0 0 15px rgba(99,102,241,0.3)" : "none",
          }}
          onClick={onTogglePoll}
          data-tip="Polls"
          onMouseEnter={hoverIn}
          onMouseLeave={(e) => hoverOut(e, pollOpen)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="6"  y1="20" x2="6"  y2="14" />
          </svg>
        </button>

        <div className="w-px h-7 shrink-0" style={{ background: "rgba(255,255,255,0.08)" }} />

        {/* ── Privacy Toggle (Owner only) ── */}
        {isOwner && (
          <button
            className={`has-tip transition-all duration-300 ${isPrivate ? "ctrl-feat-on" : ""}`}
            style={{
              ...baseStyle,
              background: isPrivate ? "rgba(239, 68, 68, 0.15)" : "rgba(255,255,255,0.04)",
              borderColor: isPrivate ? "rgba(239, 68, 68, 0.4)" : "rgba(255,255,255,0.08)",
              boxShadow: isPrivate ? "0 0 15px rgba(239, 68, 68, 0.25)" : "none",
            }}
            onClick={() => onTogglePrivacy(!isPrivate)}
            data-tip={isPrivate ? "Make Public" : "Make Private"}
            onMouseEnter={hoverIn}
            onMouseLeave={(e) => hoverOut(e, isPrivate)}
          >
            {isPrivate ? (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" /></svg>
            )}
          </button>
        )}

        <div className="w-px h-7 shrink-0" style={{ background: "rgba(255,255,255,0.08)" }} />

        {/* ── Chat toggle ── */}
        <button
          title="Chat"
          className={`has-tip ${chatOpen ? "ctrl-feat-on" : ""}`}
          style={baseStyle}
          onClick={onToggleChat}
          data-tip={chatOpen ? "Close chat" : "Open chat"}
          onMouseEnter={hoverIn}
          onMouseLeave={(e) => hoverOut(e, chatOpen)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
        </button>
        <div className="w-px h-7 shrink-0" style={{ background: "rgba(255,255,255,0.08)" }} />
      </div>
    </div>
  );
}


// ─────────────────────────────────────────────────────────────
// COMPONENT — ParticipantsDrawer
// ─────────────────────────────────────────────────────────────
function ParticipantsDrawer({ 
  isOpen, 
  onClose, 
  users, 
  waitlist, 
  isHost, 
  onAdmit,
  onMute,
  onRemove,
  onLowerHand
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  users: User[]; 
  waitlist: { socketId: string; name: string }[]; 
  isHost: boolean; 
  onAdmit: (socketId: string) => void;
  onMute: (socketId: string) => void;
  onRemove: (socketId: string) => void;
  onLowerHand: (socketId: string) => void;
}) {
  return (
    <div 
      className={`fixed top-0 right-0 h-full w-80 z-[60] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      style={{
        background: 'rgba(8, 8, 8, 0.8)',
        backdropFilter: 'blur(30px) saturate(180%)',
        borderLeft: '1px solid rgba(255, 255, 255, 0.08)',
        boxShadow: '-20px 0 50px rgba(0,0,0,0.5)'
      }}
    >
      <div className="p-6 h-full flex flex-col">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-xl font-bold text-white/90">Participants</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 grid place-items-center transition-colors">
            ✕
          </button>
        </div>

        {isHost && waitlist.length > 0 && (
          <div className="mb-8">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-blue-400 mb-4 px-1">Waiting Room ({waitlist.length})</h4>
            <div className="space-y-3">
              {waitlist.map((u) => (
                <div key={u.socketId} className="flex items-center justify-between p-3 rounded-xl bg-blue-500/5 border border-blue-500/10">
                  <span className="text-sm font-medium text-white/80">{u.name}</span>
                  <button 
                    onClick={() => onAdmit(u.socketId)}
                    className="px-3 py-1 rounded-lg bg-blue-500 text-white text-[10px] font-bold hover:bg-blue-600 transition-colors"
                  >
                    Admit
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <h4 className="text-[10px] font-bold uppercase tracking-widest text-white/30 mb-4 px-1">Online ({users.length})</h4>
        <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
          {users.map((u) => (
            <div key={u.id} className="flex items-center gap-3 p-1">
              <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 grid place-items-center text-sm font-bold text-white/60">
                {u.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white/90 truncate">{u.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className={`w-1.5 h-1.5 rounded-full ${u.isMuted ? 'bg-red-500' : 'bg-green-500'}`} />
                  <span className="text-[10px] text-white/30 uppercase tracking-tighter">{u.isMuted ? 'Muted' : 'Live'}</span>
                  {u.totalSpeakingTime && u.totalSpeakingTime > 0 && (
                    <>
                      <span className="text-[10px] text-white/10">•</span>
                      <span className="text-[10px] text-blue-400/60 uppercase tracking-tighter font-bold">
                        {Math.floor(u.totalSpeakingTime)}s
                      </span>
                    </>
                  )}
                </div>
              </div>
              
              {/* Moderation Controls in List */}
              {isHost && !u.isSelf && (
                <div className="flex items-center gap-1">
                  {u.handRaised && (
                    <button 
                      onClick={() => onLowerHand(u.id)}
                      className="p-1.5 rounded-lg bg-orange-500/10 hover:bg-orange-500/20 text-xs text-orange-400/60 hover:text-orange-400 transition-colors"
                      title="Lower Hand"
                    >
                      👇
                    </button>
                  )}
                  <button 
                    onClick={() => onMute(u.id)}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-white/40 hover:text-white/80 transition-colors"
                    title="Mute"
                  >
                    🔇
                  </button>
                  <button 
                    onClick={() => onRemove(u.id)}
                    className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-xs text-red-400/60 hover:text-red-400 transition-colors"
                    title="Remove"
                  >
                    ✕
                  </button>
                </div>
              )}

              {u.handRaised && <span className="text-sm scale-110 ml-2">✋</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// HOOK — Sound Alerts via Web Audio API (no external files)
// ─────────────────────────────────────────────────────────────
function useSoundAlerts() {
  const play = (type: "join" | "leave" | "hand" | "reaction" | "message") => {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      const configs = {
        join:     { freq: [523, 659],  dur: 0.12, vol: 0.12 },
        leave:    { freq: [659, 523],  dur: 0.12, vol: 0.10 },
        hand:     { freq: [880, 1047], dur: 0.10, vol: 0.12 },
        reaction: { freq: [1047],      dur: 0.08, vol: 0.10 },
        message:  { freq: [784],       dur: 0.08, vol: 0.09 },
      };
      const c = configs[type];
      gain.gain.setValueAtTime(c.vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + c.dur * c.freq.length);
      osc.type = "sine";
      c.freq.forEach((f, i) => {
        osc.frequency.setValueAtTime(f, ctx.currentTime + i * c.dur);
      });
      osc.start(); osc.stop(ctx.currentTime + c.dur * c.freq.length + 0.05);
    } catch { /* AudioContext blocked */ }
  };
  return play;
}

// ─────────────────────────────────────────────────────────────
// COMPONENT — EmojiBar  (floating emoji reactions)
// ─────────────────────────────────────────────────────────────
const REACTION_EMOJIS = ["👍","❤️","😂","🔥","👏","💯"];
type FloatingEmoji = { id: number; emoji: string; x: number };

type FloatingItem = { id: number; emoji: string; x: number; name: string };

function EmojiBar({ onReact, myName }: { onReact: (e: string) => void; myName: string }) {
  const [floating, setFloating] = React.useState<FloatingItem[]>([]);
  const counter = useRef(0);

  const spawnFloat = (emoji: string, name: string) => {
    const id = ++counter.current;
    const x = 15 + Math.random() * 70;
    setFloating(f => [...f, { id, emoji, x, name }]);
    setTimeout(() => setFloating(f => f.filter(e => e.id !== id)), 2400);
  };

  // Listen for reactions from OTHER participants
  useEffect(() => {
    const onReaction = ({ emoji, name }: { socketId: string; emoji: string; name: string }) => {
      spawnFloat(emoji, name);
    };
    socket.on("room-reaction", onReaction);
    return () => { socket.off("room-reaction", onReaction); };
  }, []);

  const react = (emoji: string) => {
    onReact(emoji); // emits socket event; server broadcasts back to all incl. self via io.to(roomCode)
    // No local spawn here — the socket "room-reaction" listener below handles it for everyone
  };

  return (
    <div className="relative">
      {/* Global floating emoji + name badges */}
      {floating.map(f => (
        <div key={f.id}
          className="pointer-events-none fixed bottom-36 z-[500] flex flex-col items-center select-none"
          style={{ left: `${f.x}%`, animation: "float-up 2.4s ease-out forwards" }}>
          <span className="text-3xl drop-shadow-lg">{f.emoji}</span>
          <span className="text-[9px] text-white/70 bg-black/50 px-1.5 py-0.5 rounded-full mt-0.5 font-bold tracking-wide backdrop-blur-sm border border-white/10">
            {f.name}
          </span>
        </div>
      ))}
      {/* Emoji buttons */}
      <div className="flex gap-1.5">
        {REACTION_EMOJIS.map(e => (
          <button key={e} onClick={() => react(e)}
            className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 hover:scale-125 transition-all text-lg flex items-center justify-center"
            title={`React ${e}`}>
            {e}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPONENT — PollWidget (live voting)
// ─────────────────────────────────────────────────────────────
interface PollData { id: string; question: string; options: { text: string; count: number }[]; closed?: boolean; }

function PollWidget({ roomCode, isOwner }: { roomCode: string; isOwner: boolean }) {
  const [poll, setPoll] = React.useState<PollData | null>(null);
  const [voted, setVoted] = React.useState<number | null>(null);
  const [creating, setCreating] = React.useState(false);
  const [q, setQ] = React.useState("");
  const [opts, setOpts] = React.useState(["Yes", "No"]);

  useEffect(() => {
    const onCreate = (p: PollData) => { setPoll(p); setVoted(null); };
    const onUpdate = (p: PollData) => setPoll(p);
    const onClose  = (p: PollData) => setPoll({ ...p, closed: true });
    socket.on("poll-created", onCreate);
    socket.on("poll-updated", onUpdate);
    socket.on("poll-closed",  onClose);
    return () => { socket.off("poll-created", onCreate); socket.off("poll-updated", onUpdate); socket.off("poll-closed", onClose); };
  }, []);

  const createPoll = () => {
    if (!q.trim()) return;
    socket.emit("create-poll", { roomCode, question: q, options: opts.filter(o => o.trim()) });
    setCreating(false); setQ(""); setOpts(["Yes", "No"]);
  };

  const vote = (i: number) => {
    if (voted !== null || poll?.closed) return;
    socket.emit("vote-poll", { roomCode, pollId: poll!.id, optionIndex: i });
    setVoted(i);
  };

  const total = poll ? poll.options.reduce((s, o) => s + o.count, 0) : 0;

  return (
    <div className="space-y-2">
      {isOwner && !creating && (
        <button onClick={() => setCreating(true)}
          className="w-full py-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-bold hover:bg-indigo-500/20 transition">
          + Create Poll
        </button>
      )}
      {creating && (
        <div className="space-y-2 p-3 bg-white/4 border border-white/10 rounded-xl">
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Question..."
            className="w-full px-3 py-2 bg-black/30 border border-white/10 rounded-lg text-xs text-white placeholder-white/30 focus:outline-none" />
          {opts.map((o, i) => (
            <input key={i} value={o} onChange={e => setOpts(opts.map((x, j) => j === i ? e.target.value : x))}
              className="w-full px-3 py-1.5 bg-black/30 border border-white/10 rounded-lg text-xs text-white placeholder-white/30 focus:outline-none" />
          ))}
          <button onClick={() => setOpts([...opts, ""])} className="text-[10px] text-white/40 hover:text-white">+ option</button>
          <div className="flex gap-2 pt-1">
            <button onClick={createPoll} className="flex-1 py-1.5 bg-indigo-500 text-white rounded-lg text-xs font-bold">Launch</button>
            <button onClick={() => setCreating(false)} className="flex-1 py-1.5 bg-white/5 text-white/40 rounded-lg text-xs">Cancel</button>
          </div>
        </div>
      )}
      {poll && (
        <div className="p-3 bg-white/3 border border-white/10 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-white/90">{poll.question}</p>
            {poll.closed && <span className="text-[9px] text-white/30 uppercase tracking-widest">Closed</span>}
            {isOwner && !poll.closed && (
              <button onClick={() => socket.emit("close-poll", { roomCode, pollId: poll.id })}
                className="text-[9px] text-red-400 hover:text-red-300">Close</button>
            )}
          </div>
          {poll.options.map((o, i) => {
            const pct = total > 0 ? Math.round((o.count / total) * 100) : 0;
            return (
              <button key={i} onClick={() => vote(i)} disabled={voted !== null || !!poll.closed}
                className={`w-full text-left rounded-lg overflow-hidden relative transition ${voted === i ? "opacity-100" : "opacity-70 hover:opacity-100"}`}>
                <div className="absolute inset-y-0 left-0 bg-indigo-500/25 transition-all" style={{ width: `${pct}%` }} />
                <div className="relative z-10 flex justify-between px-3 py-1.5">
                  <span className="text-[11px] text-white">{o.text}</span>
                  <span className="text-[10px] text-white/50">{pct}%</span>
                </div>
              </button>
            );
          })}
          <p className="text-[9px] text-white/20 text-right">{total} vote{total !== 1 ? "s" : ""}</p>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPONENT — SpeakingLeaderboard
// ─────────────────────────────────────────────────────────────
type LeaderEntry = { userId: string; name: string; seconds: number };

function SpeakingLeaderboard({ roomCode }: { roomCode: string }) {
  const [board, setBoard] = React.useState<LeaderEntry[]>([]);

  useEffect(() => {
    const onStats = ({ leaderboard }: { leaderboard: LeaderEntry[] }) => setBoard(leaderboard);
    socket.on("speaking-stats", onStats);
    return () => { socket.off("speaking-stats", onStats); };
  }, []);

  if (board.length === 0) return (
    <p className="text-[10px] text-white/20 italic text-center py-2">No speaking data yet</p>
  );

  const max = board[0].seconds || 1;
  return (
    <div className="space-y-2">
      {board.slice(0, 5).map((e, i) => (
        <div key={e.userId} className="flex items-center gap-3">
          <span className="text-[10px] text-white/30 w-4 text-right">{i + 1}</span>
          <div className="flex-1 space-y-0.5">
            <div className="flex justify-between">
              <span className="text-[11px] text-white/80 font-medium truncate max-w-[120px]">{e.name}</span>
              <span className="text-[10px] text-white/30">{Math.floor(e.seconds / 60)}m {e.seconds % 60}s</span>
            </div>
            <div className="h-1 rounded-full bg-white/5 overflow-hidden">
              <div className="h-full rounded-full bg-indigo-400/60 transition-all duration-700"
                style={{ width: `${(e.seconds / max) * 100}%` }} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPONENT — VolumeSlider per peer
// ─────────────────────────────────────────────────────────────
const gainNodes = new Map<string, GainNode>();
let sharedAudioCtx: AudioContext | null = null;

function useVolumeControl(peerId: string, audioEl: HTMLAudioElement | null) {
  const [volume, setVolume] = React.useState(100);
  useEffect(() => {
    if (!audioEl) return;
    try {
      if (!sharedAudioCtx) sharedAudioCtx = new AudioContext();
      if (!gainNodes.has(peerId)) {
        const src = sharedAudioCtx.createMediaElementSource(audioEl);
        const gain = sharedAudioCtx.createGain();
        src.connect(gain); gain.connect(sharedAudioCtx.destination);
        gainNodes.set(peerId, gain);
      }
    } catch { /* already connected */ }
  }, [peerId, audioEl]);

  const setVol = (v: number) => {
    setVolume(v);
    const gain = gainNodes.get(peerId);
    if (gain && sharedAudioCtx) gain.gain.setValueAtTime(v / 100, sharedAudioCtx.currentTime);
  };
  return { volume, setVol };
}

// ─────────────────────────────────────────────────────────────
// COMPONENT — PollToast (global floating notification for all participants)
// ─────────────────────────────────────────────────────────────
interface ActivePoll {
  id: string;
  question: string;
  options: { text: string; count: number }[];
  durationSeconds: number;
  closed?: boolean;
}

function PollToast({ roomCode }: { roomCode: string }) {
  const [activePoll, setActivePoll] = React.useState<ActivePoll | null>(null);
  const [countdown, setCountdown] = React.useState(10);
  const [voted, setVoted] = React.useState<number | null>(null);
  const [visible, setVisible] = React.useState(false);

  useEffect(() => {
    const onCreate = (p: ActivePoll) => {
      setActivePoll(p);
      setCountdown(p.durationSeconds ?? 10);
      setVoted(null);
      setVisible(true);
    };
    const onCountdown = ({ pollId, remaining }: { pollId: string; remaining: number }) => {
      setActivePoll(prev => {
        if (!prev || prev.id !== pollId) return prev;
        setCountdown(remaining);
        return prev;
      });
    };
    const onUpdate = (p: { id: string; options: { text: string; count: number }[] }) => {
      setActivePoll(prev => prev?.id === p.id ? { ...prev, options: p.options } : prev);
    };
    const onClose = (p: { id: string }) => {
      setActivePoll(prev => prev?.id === p.id ? { ...prev, closed: true } : prev);
      // dismiss toast after 3s
      setTimeout(() => setVisible(false), 3000);
    };

    socket.on("poll-created",   onCreate);
    socket.on("poll-countdown", onCountdown);
    socket.on("poll-updated",   onUpdate);
    socket.on("poll-closed",    onClose);
    return () => {
      socket.off("poll-created",   onCreate);
      socket.off("poll-countdown", onCountdown);
      socket.off("poll-updated",   onUpdate);
      socket.off("poll-closed",    onClose);
    };
  }, []);

  const vote = (i: number) => {
    if (!activePoll || voted !== null || activePoll.closed) return;
    socket.emit("vote-poll", { roomCode, pollId: activePoll.id, optionIndex: i });
    setVoted(i);
  };

  if (!visible || !activePoll) return null;

  const total = activePoll.options.reduce((s, o) => s + o.count, 0);
  const dur   = activePoll.durationSeconds ?? 10;
  // SVG ring
  const R = 16, C = 2 * Math.PI * R;
  const pct = activePoll.closed ? 0 : countdown / dur;
  const dash = C * pct;

  return (
    <div
      className="fixed bottom-44 left-1/2 -translate-x-1/2 z-[600] w-80"
      style={{ animation: "poll-slide-up 0.4s cubic-bezier(0.16,1,0.3,1) forwards" }}
    >
      <div
        className="rounded-2xl p-4 shadow-2xl border"
        style={{
          background: "rgba(10,10,18,0.95)",
          backdropFilter: "blur(30px)",
          borderColor: activePoll.closed ? "rgba(255,255,255,0.06)" : "rgba(99,102,241,0.35)",
          boxShadow: activePoll.closed ? "none" : "0 0 30px rgba(99,102,241,0.15)",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {!activePoll.closed && (
              <svg width="36" height="36" className="shrink-0 -rotate-90">
                <circle cx="18" cy="18" r={R} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="2.5" />
                <circle cx="18" cy="18" r={R} fill="none" stroke="rgba(99,102,241,0.8)" strokeWidth="2.5"
                  strokeDasharray={`${dash} ${C}`} strokeLinecap="round"
                  style={{ transition: "stroke-dasharray 0.9s linear" }} />
                <text x="18" y="22" textAnchor="middle" fill="white" fontSize="9" fontFamily="inherit"
                  style={{ transform: "rotate(90deg)", transformOrigin: "18px 18px" }}>
                  {countdown}
                </text>
              </svg>
            )}
            <div>
              <p className="text-[9px] uppercase tracking-widest font-bold text-indigo-400/80 mb-0.5">
                {activePoll.closed ? "Poll Ended" : "📊 Live Poll"}
              </p>
              <p className="text-sm font-bold text-white/90 leading-snug">{activePoll.question}</p>
            </div>
          </div>
          <button onClick={() => setVisible(false)} className="text-white/20 hover:text-white/60 text-xs">✕</button>
        </div>

        {/* Options */}
        <div className="space-y-2">
          {activePoll.options.map((o, i) => {
            const pctBar = total > 0 ? Math.round((o.count / total) * 100) : 0;
            const isMyVote = voted === i;
            return (
              <button key={i} onClick={() => vote(i)}
                disabled={voted !== null || !!activePoll.closed}
                className={`w-full text-left rounded-xl overflow-hidden relative transition-all ${
                  isMyVote ? "ring-1 ring-indigo-500/60" : ""
                } ${voted !== null || activePoll.closed ? "cursor-default" : "hover:scale-[1.01] active:scale-[0.99]"}`}
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
              >
                {/* Fill bar */}
                <div className="absolute inset-y-0 left-0 rounded-xl transition-all duration-700"
                  style={{
                    width: `${pctBar}%`,
                    background: isMyVote ? "rgba(99,102,241,0.25)" : "rgba(255,255,255,0.05)",
                  }} />
                <div className="relative z-10 flex justify-between items-center px-3 py-2">
                  <span className="text-xs font-medium text-white/80">{o.text}</span>
                  {(voted !== null || activePoll.closed) && (
                    <span className="text-[10px] text-white/40 font-mono">{pctBar}%</span>
                  )}
                  {isMyVote && <span className="text-[10px] text-indigo-400">✓ Your vote</span>}
                </div>
              </button>
            );
          })}
        </div>

        {total > 0 && (
          <p className="text-[9px] text-white/20 text-right mt-2">{total} vote{total !== 1 ? "s" : ""}</p>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// PAGE — Room  (default export)
// ─────────────────────────────────────────────────────────────
export default function Room() {
  const params = useParams();
  const router = useRouter();
  const roomId = params.roomId as string;

  const [mounted, setMounted] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [isPollOpen, setIsPollOpen] = useState(false);
  const [isRecordingModalOpen, setIsRecordingModalOpen] = useState(false);
  const [roomTheme, setRoomTheme] = useState("default");
  const [networkStatsOpen, setNetworkStatsOpen] = useState(false);

  const { 
    isMuted, 
    toggleMute, 
    users, 
    handRaised, 
    raiseHand, 
    lowerHand,
    isHost,
    ownerId,
    isLocked,
    isPrivate,
    lockRoom,
    unlockRoom,
    togglePrivacy,
    muteParticipant,
    removeParticipant,
    waitlist,
    admitParticipant,
    isWaitingForAdmission,
    sendRoomReaction,
    isRecording,
    startRecording,
    stopRecording,
    lastReaction,
    userName,
    userEmail,
    lowerParticipantHand,
    localAnalyser,
    activeSpeakerAnalyser,
    // new features
    isNoiseSuppressed,
    toggleNoiseSuppression,
    isSpectator,
    setSpectatorMode,
  } = useVoiceRoom(roomId);

  const playSound = useSoundAlerts();

  // Sound alert triggers
  const prevUserCount = useRef(0);
  useEffect(() => {
    const cur = users.length;
    if (cur > prevUserCount.current) playSound("join");
    else if (cur < prevUserCount.current) playSound("leave");
    prevUserCount.current = cur;
  }, [users.length]);

  const prevHandRaised = useRef(false);
  useEffect(() => {
    if (handRaised && !prevHandRaised.current) playSound("hand");
    prevHandRaised.current = handRaised;
  }, [handRaised]);

  useEffect(() => {
    if (lastReaction) playSound("reaction");
  }, [lastReaction]);

  useEffect(() => { setMounted(true); }, []);

  const isOwner = useMemo(() => {
    const currentUserId = typeof window !== "undefined" ? localStorage.getItem("userId") : null;
    console.log("🛠️ [Room] ownerId check:", { ownerId, currentUserId, match: currentUserId === ownerId });
    return ownerId && currentUserId === ownerId;
  }, [ownerId]);

  if (isWaitingForAdmission) {
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-6 text-center">
        <style>{ROOM_STYLES}</style>
        <div className="w-20 h-20 rounded-3xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-3xl mb-8 animate-pulse">
           🔒
        </div>
        <h2 className="text-2xl font-bold text-white/90 mb-3 tracking-tight">Room is locked</h2>
        <p className="text-white/40 text-sm max-w-xs mb-8 leading-relaxed">
          The host has been notified of your request to join. Please wait a moment while they admit you.
        </p>
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10">
          <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-bounce" />
          <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400/80">Waiting for host</span>
        </div>
        <button 
          onClick={() => router.push('/')}
          className="mt-12 text-xs font-medium text-white/20 hover:text-white/60 transition-colors"
        >
          Cancel and return home
        </button>
      </div>
    );
  }

  return (
    <>
      <style>{ROOM_STYLES}</style>

      <CustomCursor />

      <div
        className="relative flex flex-col min-h-screen overflow-hidden"
        style={{ background: roomTheme === "minimal" ? "#080808" : "#050505", cursor: "none" }}
      >
        <BackgroundLayers theme={roomTheme} />

        <TopBar 
          roomId={roomId} 
          mounted={mounted} 
          onLeave={() => router.push("/dashboard")} 
          currentTheme={roomTheme}
          onThemeChange={setRoomTheme}
          activeSpeakerAnalyser={activeSpeakerAnalyser}
          themeColor={THEME_COLORS[roomTheme] || THEME_COLORS.default}
          waitlistCount={isHost ? waitlist.length : 0}
          onToggleStats={() => {
             setNetworkStatsOpen(!networkStatsOpen);
             setChatOpen(false);
             setParticipantsOpen(false);
             setIsPollOpen(false);
          }}
          statsOpen={networkStatsOpen}
        />

        <main className={`relative z-10 flex-1 flex flex-col items-center justify-center gap-8 px-5 py-8 transition-all duration-500 ${chatOpen || participantsOpen ? 'pr-80' : ''}`}>
          <div className="flex-1 flex flex-col items-center justify-center w-full max-w-4xl">
            <UsersGrid 
              users={users} 
              mounted={mounted} 
              ownerId={ownerId}
              canModerate={isHost}
              onMute={muteParticipant}
              onRemove={removeParticipant}
              onLowerHand={lowerParticipantHand}
            />
          </div>

          <div className="shrink-0 pb-10">
            {/* Emoji Reaction Bar */}
            <div className="flex justify-center mb-3">
              <EmojiBar
                myName={userName}
                onReact={(emoji) => {
                  sendRoomReaction(emoji);
                  playSound("reaction");
                }}
              />
            </div>
            <ControlsBar
              isMuted={isMuted}
              onToggleMute={toggleMute}
              mounted={mounted}
              chatOpen={chatOpen}
              onToggleChat={() => {
                setChatOpen(!chatOpen);
                setParticipantsOpen(false);
              }}
              handRaised={handRaised}
              onToggleHand={handRaised ? lowerHand : raiseHand}
              isHost={isHost}
              isOwner={!!isOwner}
              isLocked={isLocked}
              onToggleLock={isLocked ? unlockRoom : lockRoom}
              participantsOpen={participantsOpen}
              onToggleParticipants={() => {
                setParticipantsOpen(!participantsOpen);
                setChatOpen(false);
              }}
              pollOpen={isPollOpen}
              onTogglePoll={() => setIsPollOpen(p => !p)}
              userName={userName}
              currentUserEmail={userEmail}
              isRecording={isRecording}
              onToggleRecording={isRecording ? stopRecording : startRecording}
              isPrivate={isPrivate}
              onTogglePrivacy={togglePrivacy}
              waitlistCount={isHost ? waitlist.length : 0}
            />
            {/* Noise suppression & Spectator row */}
            <div className="flex justify-center gap-3 mt-3">
              <button onClick={toggleNoiseSuppression}
                title={isNoiseSuppressed ? "Noise suppression ON" : "Noise suppression OFF"}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-bold border transition ${isNoiseSuppressed ? "bg-green-500/10 border-green-500/30 text-green-400" : "bg-white/5 border-white/10 text-white/30"}`}>
                🎙 Noise {isNoiseSuppressed ? "ON" : "OFF"}
              </button>
              <button onClick={() => setSpectatorMode(!isSpectator)}
                title={isSpectator ? "Switch to Speaker" : "Switch to Spectator"}
                className={`px-3 py-1.5 rounded-xl text-[10px] font-bold border transition ${isSpectator ? "bg-indigo-500/20 border-indigo-500/40 text-indigo-300" : "bg-white/5 border-white/10 text-white/30"}`}>
                {isSpectator ? "👁 Spectator" : "🎙 Speaker"}
              </button>
            </div>
          </div>
        </main>

        {/* Network Intelligence Panel */}
        <div 
          className={`fixed top-0 right-0 h-full w-80 z-[70] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${networkStatsOpen ? 'translate-x-0' : 'translate-x-full'}`}
          style={{
            background: 'rgba(8, 8, 8, 0.9)',
            backdropFilter: 'blur(40px) saturate(200%)',
            borderLeft: '1px solid rgba(139, 92, 246, 0.2)',
            boxShadow: '-20px 0 50px rgba(0,0,0,0.7)'
          }}
        >
          {networkStatsOpen && (
            <div className="h-full flex flex-col p-6">
              <div className="flex items-center justify-between mb-8">
                 <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-violet-500/20 flex items-center justify-center">
                       <div className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse shadow-glow" />
                    </div>
                    <h3 className="text-lg font-bold text-white/90 uppercase tracking-widest">Network_Stats</h3>
                 </div>
                 <button onClick={() => setNetworkStatsOpen(false)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 grid place-items-center transition-colors">
                    ✕
                 </button>
              </div>

              <div className="space-y-6">
                 {[
                   { label: "Ping (RTT)", value: "42ms", sub: "Target <50", color: "text-blue-400" },
                   { label: "Packet Loss", value: "0.00%", sub: "Lossless", color: "text-emerald-400" },
                   { label: "Jitter", value: "1.2ms", sub: "Stable", color: "text-violet-400" },
                   { label: "Stability", value: "99.98%", sub: "Atomic", color: "text-cyan-400" }
                 ].map((m, i) => (
                   <motion.div 
                     initial={{ opacity: 0, x: 20 }}
                     animate={{ opacity: 1, x: 0 }}
                     transition={{ delay: i * 0.1 }}
                     key={i} 
                     className="p-5 rounded-2xl bg-white/[0.03] border border-white/5 space-y-2 hover:bg-white/[0.05] transition-colors group"
                   >
                      <p className="text-[9px] font-black text-white/20 uppercase tracking-widest group-hover:text-white/40 transition-colors">{m.label}</p>
                      <div className="flex items-baseline justify-between">
                         <span className={`text-2xl font-black italic ${m.color}`}>{m.value}</span>
                         <span className="text-[8px] font-bold text-white/10 uppercase tracking-tighter">{m.sub}</span>
                      </div>
                      <div className="h-[1px] w-full bg-white/5" />
                   </motion.div>
                 ))}

                 <div className="mt-8 p-6 rounded-2xl bg-violet-600/5 border border-violet-500/10 flex justify-between items-center">
                    <div className="space-y-1">
                       <p className="text-[10px] font-black text-white/30 uppercase tracking-[0.3em]">Overall_Health</p>
                       <p className="text-xs font-black text-emerald-500 animate-pulse">V7_OPTIMAL_STABLE</p>
                    </div>
                    <div className="w-10 h-10 rounded-full border-2 border-emerald-500/20 flex items-center justify-center">
                       <div className="w-4 h-4 rounded-full bg-emerald-500 shadow-glow animate-ping" style={{ animationDuration: '3s' }} />
                    </div>
                 </div>
              </div>

              <div className="mt-auto pt-10 border-t border-white/5 space-y-4">
                 <p className="text-[8px] font-black text-white/10 uppercase tracking-[0.5em] text-center italic">VOICEROOM_TELEMETRY_V7</p>
              </div>
            </div>
          )}
        </div>

        {/* Side Panels */}
        <div 
          className={`fixed top-0 right-0 h-full w-80 z-[60] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${chatOpen ? 'translate-x-0' : 'translate-x-full'}`}
          style={{
            background: 'rgba(8, 8, 8, 0.8)',
            backdropFilter: 'blur(30px) saturate(180%)',
            borderLeft: '1px solid rgba(255, 255, 255, 0.08)',
            boxShadow: '-20px 0 50px rgba(0,0,0,0.5)'
          }}
        >
          {chatOpen && (
            <div className="h-full flex flex-col p-6">
              <div className="flex items-center justify-between mb-6">
                 <h3 className="text-xl font-bold text-white/90">Chat</h3>
                 <button onClick={() => setChatOpen(false)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 grid place-items-center transition-colors">
                    ✕
                 </button>
              </div>
              <div className="flex-1 min-h-0 bg-white/[0.02] rounded-3xl border border-white/5 overflow-hidden">
                <ChatComponent 
                  socket={socket}
                  roomCode={roomId} 
                  userId={localStorage.getItem("userId") || ""}
                  userName={userName} 
                />
              </div>
            </div>
          )}
        </div>

        <ParticipantsDrawer 
          isOpen={participantsOpen}
          onClose={() => setParticipantsOpen(false)}
          users={users}
          waitlist={waitlist}
          isHost={isHost}
          onAdmit={admitParticipant}
          onMute={muteParticipant}
          onRemove={removeParticipant}
          onLowerHand={lowerParticipantHand}
        />
        {/* ── Standalone Poll Panel (visible to everyone via poll button) ── */}
        <div
          className={`fixed top-0 right-0 h-full w-80 z-[65] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${isPollOpen ? "translate-x-0" : "translate-x-full"}`}
          style={{ background: "rgba(6,6,6,0.92)", backdropFilter: "blur(30px)", borderLeft: "1px solid rgba(99,102,241,0.15)" }}
        >
          {isPollOpen && (
            <div className="h-full flex flex-col p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(99,102,241,0.9)" strokeWidth="2" strokeLinecap="round">
                      <line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-white/90">Live Polls</h3>
                </div>
                <button onClick={() => setIsPollOpen(false)} className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 grid place-items-center transition-colors text-white/40 hover:text-white">✕</button>
              </div>
              <div className="flex-1 overflow-y-auto space-y-6">
                <PollWidget roomCode={roomId} isOwner={isOwner} />
                <div className="border-t border-white/5 pt-4">
                  <h4 className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-3">Speaking Leaderboard</h4>
                  <SpeakingLeaderboard roomCode={roomId} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <RecordingRequestModal 
        isOpen={isRecordingModalOpen} 
        onClose={() => setIsRecordingModalOpen(false)} 
        initialRoomCode={roomId}
      />

      {/* Global Poll Toast — appears for ALL participants when a poll is launched */}
      <PollToast roomCode={roomId} />
    </>
  );
}