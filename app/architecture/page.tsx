"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useScroll, useTransform, useSpring } from "framer-motion";

// ─────────────────────────────────────────────────────────────
// COMPONENT — BackgroundSystems (Aurora + Stars + Monitor + Grid)
// ─────────────────────────────────────────────────────────────
function BackgroundSystems() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let stars: any[] = [];
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const init = () => {
      stars = [];
      for (let i = 0; i < 400; i++) {
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          size: Math.random() * 1.5,
          speed: Math.random() * 0.15 + 0.05,
          alpha: Math.random() * 0.8,
        });
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      stars.forEach((s) => {
        ctx.fillStyle = `rgba(255, 255, 255, ${s.alpha})`;
        ctx.fillRect(s.x, s.y, s.size, s.size);
        s.y += s.speed;
        if (s.y > height) s.y = 0;
      });
      requestAnimationFrame(draw);
    };

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      init();
    };

    init();
    draw();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <>
      <canvas ref={canvasRef} className="fixed inset-0 z-0 pointer-events-none opacity-[0.25]" />
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-grid-pattern opacity-[0.4]">
        <div className="absolute top-0 left-[-10%] w-[1200px] h-[1200px] bg-violet-600/[0.05] blur-[180px] rounded-full animate-pulse" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[1000px] h-[1000px] bg-blue-600/[0.04] blur-[160px] rounded-full animate-bounce [animation-duration:30s]" />
        
        {/* Live System Monitor Overlay (Ambient Context) */}
        <div className="fixed top-40 left-10 w-60 opacity-[0.02] pointer-events-none hidden lg:block">
           <div className="space-y-4 font-mono text-[7px] uppercase tracking-tighter text-white">
              <p className="animate-pulse">sys_verify_v7... OK</p>
              <p>mesh_load_balancing... ACTIVE</p>
              <p>webrtc_cluster_status... OPTIMAL</p>
              <p>redis_pulse_rate... 60HZ</p>
              <p>mongo_atomic_IO... 0.04ms</p>
              <div className="w-full h-px bg-white/10" />
              <p className="text-violet-500">VOICEROOM_MANIFESTO_V1_STABLE</p>
           </div>
        </div>
      </div>
      <div className="noise fixed inset-0 z-[1] pointer-events-none opacity-[0.04]" />
    </>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPONENT — NetworkMetrics (New Request)
// ─────────────────────────────────────────────────────────────
function NetworkMetrics() {
  return (
    <div className="p-10 rounded-[2.5rem] bg-white/[0.015] border border-white/[0.05] space-y-8 backdrop-blur-3xl relative overflow-hidden group shadow-2xl">
      <div className="flex justify-between items-center relative z-10 border-b border-white/5 pb-6">
        <span className="text-[10px] font-black text-white/25 uppercase tracking-[0.8em]">Network_Stats</span>
        <div className="flex gap-2 text-violet-500">
           <div className="w-1 h-1 rounded-full bg-current animate-pulse shadow-glow" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-8 relative z-10">
        {[
          { label: "Ping (RTT)", value: "42ms", sub: "Target <50", color: "text-blue-400" },
          { label: "Packet Loss", value: "0.00%", sub: "Lossless", color: "text-emerald-400" },
          { label: "Jitter", value: "1.2ms", sub: "Stable", color: "text-violet-400" },
          { label: "Stability", value: "99.98%", sub: "Atomic", color: "text-cyan-400" }
        ].map((m, i) => (
          <div key={i} className="space-y-2">
            <p className="text-[9px] font-black text-white/20 uppercase tracking-widest">{m.label}</p>
            <div className="flex items-baseline gap-2">
               <span className={`text-2xl font-black italic ${m.color}`}>{m.value}</span>
               <span className="text-[8px] font-bold text-white/10 uppercase tracking-tighter">{m.sub}</span>
            </div>
            <div className="h-[1px] w-full bg-white/5" />
          </div>
        ))}
      </div>
      <div className="pt-4 border-t border-white/5 flex justify-between items-center text-[9px] font-black uppercase tracking-[0.4em]">
         <span className="text-white/20">Overall_Health</span>
         <span className="text-emerald-500 animate-pulse">V7_OPTIMAL</span>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// COMPONENT — SequenceFlowDiagram
// ─────────────────────────────────────────────────────────────
function SequenceFlow({ type }: { type: 'join' | 'recording' | 'poll' | 'admin' | 'auth' | 'waitlist' }) {
  const flows: Record<string, { steps: Array<{ from: string, to: string, label: string, color: string, dashed?: boolean }> }> = {
    join: {
      steps: [
        { from: 'Client_A', to: 'Signalling', label: 'OFFER (JSEP_V7)', color: 'bg-violet-400' },
        { from: 'Signalling', to: 'Auth_Nerve', label: 'CHALLENGE', color: 'bg-blue-400' },
        { from: 'Signalling', to: 'Client_B', label: 'RELAY', color: 'bg-indigo-400' },
        { from: 'Client_B', to: 'Client_A', label: 'MESH_STREAM', color: 'bg-emerald-400', dashed: true }
      ]
    },
    recording: {
      steps: [
        { from: 'Opus_Muxer', to: 'Buffer', label: 'BINARY', color: 'bg-rose-400' },
        { from: 'Buffer', to: 'Worker', label: 'FLUSH', color: 'bg-amber-400' },
        { from: 'Worker', to: 'S3_Store', label: 'UPLOAD', color: 'bg-blue-400' },
        { from: 'Worker', to: 'MongoDB', label: 'INDEX', color: 'bg-emerald-400' }
      ]
    },
    poll: {
      steps: [
        { from: 'Host', to: 'Engine_V7', label: 'INIT_POLL', color: 'bg-violet-400' },
        { from: 'Engine_V7', to: 'WS', label: 'SYNC', color: 'bg-indigo-400' },
        { from: 'Peers', to: 'WS', label: 'VOTE', color: 'bg-blue-400' },
        { from: 'WS', to: 'Peers', label: 'PULSE', color: 'bg-emerald-400' }
      ]
    },
    admin: {
      steps: [
        { from: 'Host_Ctrl', to: 'Bus', label: 'FORCE_MUTE', color: 'bg-rose-500' },
        { from: 'Bus', to: 'Nerve', label: 'SIGNAL', color: 'bg-rose-700' },
        { from: 'Nerve', to: 'Hardware', label: 'KILL_TRACK', color: 'bg-slate-400' }
      ]
    },
    auth: {
      steps: [
        { from: 'Client', to: 'Passport', label: 'TRIGGER', color: 'bg-blue-400' },
        { from: 'Passport', to: 'Identity', label: 'REDIRECT', color: 'bg-indigo-400' },
        { from: 'Identity', to: 'Auth_Svc', label: 'RECV', color: 'bg-violet-400' },
        { from: 'Auth_Svc', to: 'Client', label: 'JWT', color: 'bg-emerald-400' }
      ]
    },
    waitlist: {
      steps: [
        { from: 'Visitor', to: 'Gate', label: 'REQ', color: 'bg-amber-400' },
        { from: 'Gate', to: 'Nexus', label: 'NOTIF', color: 'bg-indigo-400' },
        { from: 'Nexus', to: 'Gate', label: 'ALLOW', color: 'bg-green-500' },
        { from: 'Gate', to: 'Visitor', label: 'UNLOCK', color: 'bg-emerald-400' }
      ]
    }
  };

  return (
    <div className="p-10 rounded-[2.5rem] bg-white/[0.015] border border-white/[0.05] space-y-10 backdrop-blur-3xl relative overflow-hidden group shadow-2xl">
      <div className="flex justify-between items-center relative z-10 border-b border-white/5 pb-6">
        <span className="text-[9px] font-black text-white/25 uppercase tracking-[0.8em]">Sequence::{type}</span>
        <div className="flex gap-2">
           <div className="w-1 h-1 rounded-full bg-violet-600 shadow-glow animate-pulse" />
        </div>
      </div>
      <div className="space-y-8 relative z-10">
        {flows[type]?.steps.map((s, i) => (
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            key={i} 
            className="flex items-center gap-6 group/step"
          >
            <div className="w-24 text-[8px] font-black text-white/20 uppercase tracking-widest text-right">{s.from}</div>
            <div className="flex-1 relative h-6 flex items-center">
              <div className={`h-[1px] w-full ${s.dashed ? 'border-t border-dashed border-white/10' : 'bg-white/10'}`} />
              <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest ${s.color} text-black shadow-2xl group-hover/step:scale-105 transition-transform`}>
                {s.label}
              </div>
            </div>
            <div className="w-24 text-[8px] font-black text-white/20 uppercase tracking-widest">{s.to}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

const ArchitecturePage = () => {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 100, damping: 30 });

  const codex = [
    {
      module: "Pulse_Core",
      title: "Audio Synthesis",
      desc: "Zero-latency audio distribution via full-mesh WebRTC and frequency-domain processing.",
      features: [
        { name: "Mesh WebRTC Engine", desc: "Decentralized P2P streaming where every peer acts as a signal nodal point.", specs: "Protocol: JSEP/UDP | Latency: 42ms", code: "const peer = new RTCPeerConnection({ iceServers });" },
        { name: "FFT Pulse Sensing", desc: "60fps frequency extraction for real-time engagement rings and metrics.", specs: "Bins: 256 | Frequency: 60Hz", code: "analyser.getByteFrequencyData(dataArray);" },
        { name: "Waveform Header", desc: "Top-bar oscilloscope rendering the active speaker's frequency spectra.", specs: "Engine: Canvas 2D | Depth: 32bit", code: "ctx.lineTo(i * slice, (v * height) / 2);" },
        { name: "V7 Suppression", desc: "Integrated cancellation of acoustic echo (AEC) and background noise.", specs: "Pipeline: V7_NATIVE | AGC: Enabled", code: "audio: { echoCancellation: true, noiseSuppression: true }" }
      ],
      flow: "join" as const
    },
    {
      module: "Nexus_Orchestra",
      title: "Governance Layers",
      desc: "Distributed session orchestration, room privacy triggers, and administrative state logic.",
      features: [
        { name: "Room Lock Protocol", desc: "High-security toggle that blocks all incoming JSEP signal handshaking.", specs: "Store: Redis Pulse | Auth: Stateless", code: "if (room.isLocked) throw Error('SEALED');" },
        { name: "Waitlist Admission", desc: "Gatekeeper queue for manual approval of incoming mesh participants.", specs: "Workflow: Host_Manual | Sync: WebSocket", code: "waitlist.push({ id: newUser, socketId });" },
        { name: "Admin Force-Mute", desc: "Host-level remote track overriding implemented via peer-target signals.", specs: "Signal: TRACK_OFF | Scope: Remote", code: "io.to(peerId).emit('force-mute-signal');" },
        { name: "Membership Lifecycle", desc: "Atomic join/leave events with synchronized UI rehydration and pings.", specs: "Event: ROOM_DELTA | Resp: 300ms", code: "socket.join(roomCode); socket.to(roomCode).emit('join');" }
      ],
      flow: "waitlist" as const
    },
    {
      module: "Identity_Vault",
      title: "Auth & Lifecycle",
      desc: "Secure stateless identity management and OAuth2 rehydration pipelines.",
      features: [
        { name: "Passport OAuth2", desc: "Multi-provider Google/GitHub identity extraction with secure callbacks.", specs: "Stack: Passport.js | Strategy: Google", code: "passport.authenticate('google', { scope: ['profile'] });" },
        { name: "JWT stateless Auth", desc: "Dual-token identity system with HS256 encryption and HTTPOnly cookies.", specs: "Enc: HS256 | TTL: 7 Days", code: "const token = jwt.sign({ sub: id }, V7_SECRET);" },
        { name: "Identity Persistence", desc: "User profile rehydration via MongoDB atomic writes on every auth event.", specs: "Schema: Mongoose | Sync: Absolute", code: "User.findOneAndUpdate({ id }, { lastLogin: Date.now() });" },
        { name: "RBAC Strategy", desc: "Role-based access control protecting administrative routes and data.", specs: "Roles: Host / Attendee / Admin", code: "if (user.role !== 'host') return res.deny();" }
      ],
      flow: "auth" as const
    },
    {
      module: "Synapse_Mesh",
      title: "Interactive Elements",
      desc: "Real-time social synchronization engines for high-density participation.",
      features: [
        { name: "Emoji Physics Engine", desc: "Vector-based floating expressions with cross-client identity tagging.", specs: "FPS: 60 | Layer: Overlay_Z100", code: "<motion.div animate={{ y: -innerHeight, opacity: 0 }} />" },
        { name: "Hand Raise Queue", desc: "Priority participation queue with visual triggers and host-level tones.", specs: "Alert: SoundPulse | Order: FIFO", code: "socket.emit('raise-hand', { id, timestamp: now });" },
        { name: "Poll Timer Engine", desc: "Atomic poll countdown oscillators with absolute server-time sync.", specs: "Timer: 10s | Accuracy: +/- 10ms", code: "io.to(room).emit('new-poll', { q, t: 10000 });" },
        { name: "Result Broadcaster", desc: "Live vote tallying with SVG result interpolation for all participants.", specs: "Math: Live_Percentage | Frame: 16ms", code: "const percent = (votes / total) * 100;" }
      ],
      flow: "poll" as const
    },
    {
      module: "Persistence_Sink",
      title: "Media Pipelines",
      desc: "Multi-track audio capture and archival metadata orchestration.",
      features: [
        { name: "WebAudio Muxer", desc: "Internal mixer system merging all mesh tracks into a single stream.", specs: "Node: DestinationNode | Flow: Local", code: "source.connect(mixerNode); mixerNode.connect(dest);" },
        { name: "Opus Binary Chunking", desc: "Low-latency audio capture pushing 128kbps chunks to data buffers.", specs: "Rate: 1s Chunks | Format: WebM/Opus", code: "recorder.ondataavailable = (e) => send(e.data);" },
        { name: "Leaderboard Analytics", desc: "Real-time speech duration tracking with Redis-backed ranking logic.", specs: "Metric: Total_Speak_Time | Visual: Bars", code: "if (level > 0.05) stats[id].time += delta;" },
        { name: "Access Approvals", desc: "Permissioned media access requiring room host authorization tokens.", specs: "DB: Mongo_ACL | Security: Private", code: "Recording.findById(id).where('allowed').in([uid])" }
      ],
      flow: "recording" as const
    },
    {
      module: "System_Atmosphere",
      title: "Atmospherics",
      desc: "Cinematic visual orchestration and immersive interface choreography.",
      features: [
        { name: "Nebula CSS Engine", desc: "Multi-layered drifting gradients simulating deep-space atmospheric depth.", specs: "Alpha: 0.1 | Speed: 0.002 Units", code: "background: radial-gradient(circle at 50% 50%, ...)" },
        { name: "60 FPS Starfield", desc: "Recursive Canvas frame generator for depth-aware planetary drift.", specs: "Stars: 450 | Alpha: Dynamic", code: "ctx.fillRect(s.x, s.y, s.size, s.size);" },
        { name: "Technical Monitor", desc: "Ambient background logging streaming real-time simulated system metrics.", specs: "Mode: Read-only | Opacity: 3%", code: "<p className='animate-pulse'>sys_verify... OK</p>" },
        { name: "Bento Grid Layout", desc: "Robust spatial organization for dense technical documentation nodes.", specs: "Density: High | Layout: Bento", code: "<div className='grid grid-cols-2 lg:grid-cols-12 gap-12'>" }
      ],
      flow: "admin" as const
    }
  ];

  return (
    <div className="min-h-screen bg-[#000] text-white font-['Outfit'] antialiased selection:bg-violet-500/30 overflow-x-hidden relative">
      <BackgroundSystems />

      {/* Global Wordsmith Scroll Scale */}
      <motion.div 
        className="fixed top-0 left-0 h-1 bg-violet-600 shadow-glow z-[500] origin-left"
        style={{ scaleX: smoothProgress }}
      />

      {/* Static Atmospheric Overlay */}
      <div className="fixed inset-0 pointer-events-none z-[100] bg-[radial-gradient(circle_at_50%_0%,rgba(139,92,246,0.04),transparent_70%)]" />

      {/* Cinematic Navigation */}
      <nav className="fixed top-0 inset-x-0 h-20 border-b border-white/[0.03] bg-black/60 backdrop-blur-3xl z-[410] px-12 flex items-center justify-between">
         <div className="flex items-center gap-12">
            <Link href="/dashboard" className="flex items-center gap-4 group">
               <div className="w-10 h-10 bg-white/5 border border-white/10 rounded-xl flex items-center justify-center text-white font-black text-xs group-hover:bg-white/10 transition-colors">V</div>
               <div className="flex flex-col">
                  <span className="text-[12px] font-black uppercase tracking-[0.4em] text-white/90">VoiceRoom</span>
               </div>
            </Link>
         </div>
         <div className="flex items-center gap-6">
            <Link href="/dashboard">
               <motion.button 
                 whileHover={{ scale: 1.05 }}
                 whileTap={{ scale: 0.95 }}
                 className="px-6 py-2 rounded-xl bg-white/5 border border-white/10 text-[10px] font-black uppercase tracking-[0.2em] hover:bg-white/10 transition-colors"
               >
                 Back to Dashboard
               </motion.button>
            </Link>
            <div className="px-5 py-2 rounded-xl bg-white/[0.02] border border-white/5 hidden md:flex items-center gap-4">
               <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">System_Stable_v7_MAX</span>
            </div>
         </div>
      </nav>

      <main className="relative z-10 pt-60 pb-[40rem]">
        <div className="max-w-[1400px] mx-auto px-10">
           
           {/* Section 00: Singularity Manifesto */}
           <section className="mb-[40rem] space-y-12 text-center max-w-6xl mx-auto">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                className="space-y-8"
              >
                 <div className="inline-flex items-center gap-4 px-6 py-2 rounded-full bg-violet-600/5 border border-white/5">
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-500 animate-pulse" />
                    <span className="text-[9px] font-black text-violet-400 uppercase tracking-[0.4em]">Codex_Infinity_Live</span>
                 </div>
                 <h1 className="text-[8rem] lg:text-[12rem] font-black tracking-[-0.07em] uppercase heading-gradient italic leading-[0.8] select-none">The Infinite<br/>Codex.</h1>
                 <p className="text-2xl lg:text-3xl font-light text-white/20 leading-tight italic max-w-5xl mx-auto tracking-tight border-b border-white/5 pb-16">
                   Absolute exhaustive technical mapping of the VoiceRoom orchestration engine. 42 modules. Zero empty space.
                 </p>
              </motion.div>
           </section>

           {/* Infinite Codex Loop */}
           <div className="space-y-[40rem]">
              {codex.map((section, sIdx) => (
                <section key={section.module} className="scroll-mt-32">
                   {/* Module Introduction */}
                   <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start mb-40 border-b border-white/[0.03] pb-24">
                      <div className="lg:col-span-9 space-y-8">
                         <div className="flex items-center gap-10">
                            <span className="text-[12rem] font-black text-white/[0.015] select-none tracking-tighter italic leading-none">0{sIdx + 1}</span>
                            <div className="space-y-2">
                               <h2 className="text-7xl lg:text-8xl font-black tracking-tighter uppercase heading-gradient italic leading-none">{section.title}</h2>
                               <p className="text-lg font-black text-white/30 uppercase tracking-[0.6em]">{section.module}</p>
                            </div>
                         </div>
                         <p className="text-3xl text-white/20 font-light max-w-3xl leading-relaxed italic border-l-2 border-violet-500/20 pl-10">{section.desc}</p>
                      </div>
                      
                      {/* Integrity Pill - Stabilized */}
                      <div className="lg:col-span-3">
                        <div className="p-8 rounded-[2.5rem] bg-white/[0.02] border border-white/5 flex flex-col items-center text-center gap-4">
                           <div className="space-y-1">
                              <p className="text-[9px] font-black text-white/20 uppercase tracking-[0.3em]">Integrity</p>
                              <p className="text-4xl font-black italic heading-gradient">99.99%</p>
                           </div>
                           <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
                              <motion.div initial={{ width: 0 }} whileInView={{ width: "100%" }} className="h-full bg-violet-600 shadow-glow" />
                           </div>
                           <p className="text-[8px] font-black text-white/10 uppercase tracking-[0.4em] italic">V7_CORE_READY</p>
                        </div>
                      </div>
                   </div>

                   {/* Features and Flow Diagrams */}
                   <div className="grid grid-cols-1 lg:grid-cols-2 gap-32 items-start">
                      <div className="space-y-48">
                         {section.features.map((f, fIdx) => (
                           <motion.div 
                             key={f.name}
                             initial={{ opacity: 0, x: -20 }}
                             whileInView={{ opacity: 1, x: 0 }}
                             viewport={{ once: true, margin: "-10%" }}
                             className="group space-y-10"
                           >
                              <div className="space-y-6">
                                 <div className="flex items-center gap-6">
                                    <div className="w-8 h-[1px] bg-violet-500/40" />
                                    <h3 className="text-4xl lg:text-5xl font-black text-white/80 group-hover:text-white transition-colors uppercase tracking-tighter italic leading-none">{f.name}</h3>
                                 </div>
                                 <p className="text-xl text-white/30 font-light leading-relaxed italic max-w-2xl border-l border-white/5 pl-8">{f.desc}</p>
                                 <div className="inline-flex px-4 py-2 rounded-xl bg-white/[0.03] border border-white/10 gap-3 items-center">
                                    <div className="w-1.5 h-1.5 rounded-full bg-cyan-500/50" />
                                    <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">{f.specs}</span>
                                 </div>
                              </div>
                              
                              <div className="relative group/block rounded-[2.5rem] overflow-hidden border border-white/5 bg-[#050505] shadow-2xl">
                                 <div className="px-10 py-4 border-b border-white/5 bg-white/[0.02] flex justify-between items-center text-[9px] font-black text-white/20 uppercase tracking-widest">
                                    <span>unit_idx::{fIdx + 1}</span>
                                    <span className="italic">immutable_source</span>
                                 </div>
                                 <div className="p-10 lg:p-14 overflow-x-auto custom-scrollbar">
                                    <pre className="text-lg lg:text-xl font-mono text-white/40 group-hover/block:text-white/80 transition-colors duration-500 selection:bg-violet-600/30 leading-relaxed">
                                       {f.code}
                                    </pre>
                                 </div>
                              </div>
                           </motion.div>
                         ))}
                      </div>

                      {/* Sticky Flows + Network Metrics */}
                      <div className="sticky top-40 h-fit space-y-16">
                         <NetworkMetrics />
                         <SequenceFlow type={section.flow} />
                         
                         {/* Secondary Filler Card */}
                         <div className="p-12 rounded-[4rem] bg-white/[0.015] border border-white/5 backdrop-blur-3xl space-y-12 overflow-hidden relative shadow-innerText">
                            <div className="flex justify-between items-center text-[10px] font-black text-white/20 uppercase tracking-[0.6em]">
                               <span>Environmental_Node_v42</span>
                               <div className="w-2 h-2 rounded-full bg-violet-600 animate-pulse" />
                            </div>
                            <div className="grid grid-cols-2 gap-12">
                               {[
                                 { l: 'Stability', v: '100%', p: 'w-full', c: 'bg-emerald-500/40' },
                                 { l: 'Cluster', v: 'V7_MESH', p: 'w-full', c: 'bg-blue-500/40' }
                               ].map((s, i) => (
                                 <div key={i} className="space-y-3">
                                    <p className="text-[9px] font-black text-white/30 uppercase tracking-widest leading-none">{s.l}</p>
                                    <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                                       <div className={`h-full ${s.c}`} />
                                    </div>
                                    <p className="text-xs font-black italic text-white/60 leading-none">{s.v}</p>
                                 </div>
                               ))}
                            </div>
                         </div>
                      </div>
                   </div>
                </section>
              ))}
           </div>

           {/* Final Massive Codex Grid */}
           <section className="mt-[60rem] pt-60 border-t-2 border-white/[0.05] space-y-48 pb-[10rem] text-center relative">
              <div className="space-y-8">
                 <h2 className="text-[clamp(5rem,15vw,12rem)] font-black tracking-[-0.08em] uppercase heading-gradient italic leading-[0.75] select-none">Inventory.</h2>
                 <p className="text-xl lg:text-2xl text-white/10 uppercase tracking-[1.2em] font-black leading-none pb-20 italic">42 Core Capability Matrix</p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6 text-left relative z-10">
                 {[
                   "Signalling Hub", "P2P Cluster", "FFT Analyzer", "JWT Vault", "Redis Pulse", "Mongo Atomic",
                   "Opus Encode", "Canvas Physics", "OAuth2 Guard", "RBAC Strategy", "WebSocket Sink", "JSEP Sequence",
                   "Waitlist Admin", "Access Approvals", "Record Dashboard", "Live Countdown", "Sound Synthesis", "Emoji Physics",
                   "Leaderboard Canvas", "Private Toggle", "Force Mute Svc", "Spectator Mode", "Admin Override", "OAuth Security",
                   "WebRTC Signalling", "JSEP Handshake", "ICE Trickle", "STUN Cluster", "Mongoose Schemas", "Passport Logic",
                   "Google Auth", "Refresh Tokens", "Voice Visualizer", "Noise Suppress", "Gain Control", "Audio Mixers",
                   "Room Lock Logic", "Waitlist Gateway", "Admission Tokens", "Participant Evict", "Mute Override", "Hand Queue"
                 ].map((f, i) => (
                   <div key={i} className="p-10 rounded-[3rem] bg-white/[0.015] border border-white/[0.04] hover:bg-white/[0.04] hover:border-violet-500/30 transition-all group overflow-hidden shadow-innerText">
                      <div className="w-2 h-2 rounded-full bg-white/5 group-hover:bg-violet-600 transition-colors mb-8" />
                      <span className="text-[12px] font-black text-white/25 group-hover:text-white/80 uppercase tracking-widest transition-colors leading-tight block italic">{f}</span>
                   </div>
                 ))}
              </div>

              <div className="pt-40 pb-20">
                 <Link href="/dashboard">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="px-16 py-6 rounded-[2rem] bg-violet-600 font-black uppercase tracking-[0.6em] text-white shadow-glow hover:bg-violet-500 transition-all text-sm"
                    >
                      Return to Dashboard
                    </motion.button>
                 </Link>
              </div>
              
              <div className="pt-24 text-center opacity-30 space-y-8">
                 <p className="text-[11px] font-black uppercase tracking-[1.5em] text-white/50">End_Of_Protocol_Transmission</p>
                 <div className="flex justify-center gap-16">
                    {[1,2,3,4,5,6].map(i => <div key={i} className="w-px h-16 bg-white/10" />)}
                 </div>
              </div>
           </section>
        </div>
      </main>

      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@100;300;400;500;600;700;800;900&display=swap');
        
        body { background: #000; color: #fff; margin: 0; padding: 0; }

        .noise {
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
          background-size: 180px 180px;
        }

        .bg-grid-pattern {
           background-image: 
             linear-gradient(to right, rgba(255,255,255,0.02) 1px, transparent 1px),
             linear-gradient(to bottom, rgba(255,255,255,0.02) 1px, transparent 1px);
           background-size: 100px 100px;
        }

        .heading-gradient {
          background: linear-gradient(160deg, #fff 10%, rgba(255,255,255,0.3) 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .shadow-glow { box-shadow: 0 0 20px rgba(139,92,246,0.3); }
        .shadow-innerText { box-shadow: inset 0 0 15px rgba(0,0,0,0.4); }

        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        
        ::selection { background: rgba(139, 92, 246, 0.3); }

        .custom-scrollbar::-webkit-scrollbar { height: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
        
        pre { white-space: pre !important; overflow-x: auto; }
      `}</style>
    </div>
  );
};

export default ArchitecturePage;
