"use client";

import Link from "next/link";
import { useState } from "react";
import MeetingSchedulerModal from "@/components/Dashboard/MeetingSchedulerModal";

const HIRE_ME_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap');
  
  body { background: #000; overflow-x: hidden; font-family: 'Outfit', sans-serif; color: white; }
  
  .glass {
    background: rgba(255, 255, 255, 0.03);
    backdrop-filter: blur(12px);
    border: 1px border-white/10;
  }
  
  .text-glow {
    text-shadow: 0 0 20px rgba(255,255,255,0.3);
  }
  
  .orb {
    position: fixed;
    border-radius: 50%;
    filter: blur(100px);
    z-index: -1;
    pointer-events: none;
  }
  
  .orb-1 { width: 600px; height: 600px; top: -10%; left: -10%; background: radial-gradient(circle, rgba(99,102,241,0.15), transparent); }
  .orb-2 { width: 500px; height: 500px; bottom: -5%; right: -5%; background: radial-gradient(circle, rgba(168,85,247,0.12), transparent); }
  
  .resume-section {
    position: relative;
    padding-left: 24px;
    border-left: 1px solid rgba(255,255,255,0.1);
  }
  
  .resume-section::before {
    content: '';
    position: absolute;
    left: -4px;
    top: 0;
    width: 7px;
    height: 7px;
    background: #6366f1;
    border-radius: 50%;
    box-shadow: 0 0 10px #6366f1;
  }
`;

export default function HireMePage() {
  const [showContactModal, setShowContactModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);

  return (
    <div className="min-h-screen relative p-6 md:p-12 lg:p-20 overflow-y-auto">
      <style>{HIRE_ME_STYLES}</style>
      
      {/* Background Orbs */}
      <div className="orb orb-1" />
      <div className="orb orb-2" />
      <div className="fixed inset-0 bg-[url('/noise.svg')] opacity-[0.03] pointer-events-none" />

      <main className="max-w-4xl mx-auto space-y-16">
        {/* Header */}
        <header className="sticky top-0 z-[50] py-8 -mt-8 bg-black/40 backdrop-blur-md border-b border-white/5 -mx-6 md:-mx-12 lg:-mx-20 px-6 md:px-12 lg:px-20 space-y-6">
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-white/40 hover:text-white transition group">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:-translate-x-1 transition-transform">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            Back to Dashboard
          </Link>
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2">
              <h1 className="text-5xl md:text-7xl font-bold tracking-tight text-glow">Gagan Sharma</h1>
              <p className="text-xl md:text-2xl text-indigo-400 font-medium">Software Development Engineer I</p>
            </div>
            
            <div className="flex flex-wrap gap-4 text-sm font-medium text-white/60">
              <a href="mailto:Sharmagagan192@gmail.com" className="hover:text-white transition">Sharmagagan192@gmail.com</a>
              <span className="text-white/20">|</span>
              <a href="tel:+918171471401" className="hover:text-white transition">+91-8171471401</a>
              <span className="text-white/20">|</span>
              <span>Noida, U.P</span>
            </div>
          </div>

          <div className="flex gap-4">
            <a href="https://linkedin.com/in/gagansharma81" target="_blank" className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-sm flex items-center gap-2">
               LinkedIn
            </a>
            <a href="https://github.com/GagansharmaGit" target="_blank" className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-sm flex items-center gap-2">
               GitHub
            </a>
            <a href="https://leetcode.com/GaganSharma" target="_blank" className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition text-sm flex items-center gap-2">
               LeetCode
            </a>
          </div>
        </header>

        {/* Summary */}
        <section className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-white/30 pl-1">Introduction</h2>
          <div className="glass p-8 rounded-[32px] border border-white/5 relative group overflow-hidden">
             <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 blur-[40px] rounded-full group-hover:bg-indigo-500/10 transition-all duration-700" />
             <p className="text-lg text-white/80 leading-relaxed font-light">
              Backend engineer specializing in <strong className="text-white font-medium">real-time systems</strong>, distributed data pipelines, and database performance. 
              Experienced with <span className="text-indigo-400">Node.js/NestJS, Apache Kafka, Redis, MongoDB time-series</span>, PostgreSQL, and WebSockets. 
              Delivers scalable, low-latency services with strong data correctness across time zones.
            </p>
          </div>
        </section>

        {/* Education */}
        <section className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-white/30 pl-1">Education</h2>
          <div className="resume-section space-y-2">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
              <h3 className="text-xl font-bold">IIMT College of Engineering</h3>
              <span className="text-xs font-bold uppercase tracking-widest text-white/20 bg-white/5 px-3 py-1 rounded-full border border-white/5">Sept 2020 – May 2024</span>
            </div>
            <p className="text-indigo-400 font-medium">B.Tech in Computer Science and Engineering — Greater Noida, India</p>
            <p className="text-sm text-white/40">Coursework: Computer Architecture, Comparison of Learning Algorithms, Computational Theory.</p>
          </div>
        </section>

        {/* Industry Experience */}
        <section className="space-y-8">
          <h2 className="text-xs font-bold uppercase tracking-[0.1em] text-white/30 pl-1">Professional Experience</h2>
          
          <div className="space-y-12">
            {/* ITH Technologies */}
            <div className="resume-section space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xl font-bold">Software Development Engineer I</h3>
                  <p className="text-indigo-400 font-medium">ITH Technologies pvt. ltd. — Remote</p>
                </div>
                <span className="text-xs font-bold uppercase tracking-widest text-white/20 bg-white/5 px-3 py-1 rounded-full border border-white/5">Aug 2025 – Present</span>
              </div>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  "Designed and implemented a 3-tier Portfolio Snapshot System (Redis → PostgreSQL → External DB) reducing API latency to <5ms.",
                  "Engineered a high-throughput sync engine updating 100K+ user profiles every 5 minutes using parallel worker processes.",
                  "Scaled backend to handle 1,200+ RPS, validated via k6 load testing simulating 100,000 concurrent users.",
                  "Optimized complex multi-level referral hierarchies using PostgreSQL ltree, maintaining sub query performance.",
                  "Developed a production-grade Claim API with strict atomicity using Sequelize transactions + Redis distributed locking.",
                  "Built an auto-refund mechanism to handle blockchain RPC failures while preventing double payouts.",
                  "Built resilient background processing using BullMQ + Redis with retry policies and exponential backoff.",
                  "Architected real-time event streaming using Socket.IO + NestJS Gateways."
                ].map((item, i) => (
                  <li key={i} className="text-sm text-white/50 leading-relaxed list-disc list-inside hover:text-white/80 transition-colors">
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* BrainAlive AI */}
            <div className="resume-section space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                <div>
                  <h3 className="text-xl font-bold">Software Development Engineer I</h3>
                  <p className="text-indigo-400 font-medium">BrainAlive AI — Noida, India</p>
                </div>
                <span className="text-xs font-bold uppercase tracking-widest text-white/20 bg-white/5 px-3 py-1 rounded-full border border-white/5">Sep 2024 – July 2025</span>
              </div>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {[
                 "Engineered a scalable backend service using NestJS, enhancing the user referral system by applying modern design principles.",
                 "Developed a real-time leaderboard system for all users using Kafka and Redis, optimized with O(log n) complexity.",
                 "Built a real-time data streaming system with Socket.IO, handling 5K+ concurrent users and RPS.",
                 "Wrote targeted mongosh scripts to detect and eliminate 3× on-disk bloat from redundant entries.",
                 "Deployed a Kafka Connect CDC pipeline from a MongoDB replica set to S3 for immutable archival and analytics.",
                 "Managed MongoDB Time-Series collections to handle global metric data updates with timezone normalization."
               ].map((item, i) => (
                  <li key={i} className="text-sm text-white/50 leading-relaxed list-disc list-inside hover:text-white/80 transition-colors">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Projects */}
        <section className="space-y-8">
          <h2 className="text-xs font-bold uppercase tracking-widest text-white/30 pl-1">Key Projects</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="glass p-6 rounded-3xl border border-white/5 space-y-3">
              <h3 className="text-lg font-bold">Pay Ease (Payment-app)</h3>
              <p className="text-xs text-white/50 leading-relaxed">
                Engineered a Paytm-inspired payment app with P2P transfers and net banking support. 
                Built with Turborepo, Next.js, and Prisma. Validated by 50+ users.
              </p>
              <a href="https://github.com/Pay-Eaze" target="_blank" className="text-[10px] text-indigo-400 hover:underline">github.com/Pay-Eaze</a>
            </div>
            <div className="glass p-6 rounded-3xl border border-white/5 space-y-3">
              <h3 className="text-lg font-bold">AI-Driven Netflix</h3>
              <p className="text-xs text-white/50 leading-relaxed">
                Developed an AI-driven Netflix-like platform with Firebase auth and GPT-3.5 integration 
                for personalized recommendations. Reduced load times significantly.
              </p>
              <a href="https://github.com/AI-Netflix" target="_blank" className="text-[10px] text-indigo-400 hover:underline">github.com/AI-Netflix</a>
            </div>
          </div>
        </section>

        {/* Positions & Responsibility */}
        <section className="space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-widest text-white/30 pl-1">Leadership</h2>
          <div className="resume-section space-y-2">
            <h3 className="text-lg font-bold">DSA/Web Lead — Google Developer Student Clubs</h3>
            <p className="text-sm text-white/50 leading-relaxed">
              Mentored members in web development and DSA (2023-2024). 
              Conducted workshops that boosted members' proficiency by 50%.
            </p>
          </div>
        </section>

        {/* Skills & Tools */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-widest text-white/30">Languages & Frameworks</h2>
                <div className="flex flex-wrap gap-2">
                    {['C++', 'JavaScript', 'TypeScript', 'Node.js', 'NestJS', 'Express', 'React', 'Next.js', 'Socket.IO'].map(s => (
                        <span key={s} className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] font-bold text-indigo-300 uppercase tracking-tighter hover:bg-indigo-500/10 transition">{s}</span>
                    ))}
                </div>
            </div>
            <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-widest text-white/30">Data & Streaming</h2>
                <div className="flex flex-wrap gap-2">
                    {['MongoDB', 'PostgreSQL', 'Redis', 'Apache Kafka', 'CDC', 'Kafka Connect', 'S3', 'RabbitMQ'].map(s => (
                        <span key={s} className="px-3 py-1 rounded-lg bg-emerald-500/5 border border-emerald-500/10 text-[11px] font-bold text-emerald-400 uppercase tracking-tighter hover:bg-emerald-500/10 transition">{s}</span>
                    ))}
                </div>
            </div>
            <div className="space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-widest text-white/30">DevOps & Concepts</h2>
                <div className="flex flex-wrap gap-2">
                    {['Docker', 'AWS (EC2)', 'Git', 'Linux', 'Distributed Systems', 'UTC/Idempotency', 'Indexing'].map(s => (
                        <span key={s} className="px-3 py-1 rounded-lg bg-amber-500/5 border border-amber-500/10 text-[11px] font-bold text-amber-400 uppercase tracking-tighter hover:bg-amber-500/10 transition">{s}</span>
                    ))}
                </div>
            </div>
        </section>

        {/* Footer CTA */}
        <footer className="pt-20 pb-40">
           <div className="glass p-12 rounded-[40px] border border-white/5 text-center space-y-8 relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/10 to-transparent pointer-events-none" />
              <h2 className="text-4xl font-bold">Ready to collaborate?</h2>
              <p className="text-white/40 max-w-lg mx-auto">
                Currently looking for new opportunities in back-end or full-stack roles. Let's build something scalable together.
              </p>
              <div className="flex flex-col md:flex-row items-center justify-center gap-4">
                <button 
                  onClick={() => setShowContactModal(true)}
                  className="w-full md:w-auto px-10 py-4 bg-white text-black rounded-2xl font-bold hover:bg-[#f0f0f0] transition shadow-2xl flex items-center justify-center gap-2"
                >
                    🚀 Hire Me Now
                </button>
                <button 
                  onClick={() => setShowScheduleModal(true)}
                  className="w-full md:w-auto px-10 py-4 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded-2xl font-bold hover:bg-indigo-500/20 transition flex items-center justify-center gap-2"
                >
                    📅 Schedule Meeting
                </button>
                <button 
                  onClick={() => setShowContactModal(true)}
                  className="w-full md:w-auto px-10 py-4 bg-white/5 border border-white/10 rounded-2xl font-bold hover:bg-white/10 transition"
                >
                    Get in Touch
                </button>
              </div>
           </div>
        </footer>
      </main>

      {/* Contact Modal */}
      {showContactModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[200] p-4">
          <div className="bg-[#0A0A0A] rounded-[32px] p-8 max-w-sm w-full border border-indigo-500/20 shadow-[0_0_50px_rgba(99,102,241,0.2)] relative overflow-hidden text-center">
            <div className="absolute -top-24 -left-24 w-48 h-48 bg-indigo-500/10 blur-[80px] rounded-full pointer-events-none" />
            
            <h2 className="text-2xl font-bold text-white mb-6">Contact Details</h2>
            
            <div className="space-y-4">
              <div className="p-4 bg-white/5 border border-white/10 rounded-2xl flex flex-col items-center gap-2 group hover:border-indigo-500/30 transition">
                <span className="text-xs font-bold text-white/30 uppercase tracking-widest">Email</span>
                <a href="mailto:Sharmagagan192@gmail.com" className="text-indigo-400 font-bold hover:text-indigo-300 transition">Sharmagagan192@gmail.com</a>
              </div>
              
              <div className="p-4 bg-white/5 border border-white/10 rounded-2xl flex flex-col items-center gap-2 group hover:border-indigo-500/30 transition">
                <span className="text-xs font-bold text-white/30 uppercase tracking-widest">Phone</span>
                <a href="tel:+918171471401" className="text-indigo-400 font-bold hover:text-indigo-300 transition">+91-8171471401</a>
              </div>
              
              <div className="p-4 bg-white/5 border border-white/10 rounded-2xl flex flex-col items-center gap-2 group hover:border-indigo-500/30 transition">
                <span className="text-xs font-bold text-white/30 uppercase tracking-widest">Connect</span>
                <a href="https://linkedin.com/in/gagansharma81" target="_blank" className="text-indigo-400 font-bold hover:text-indigo-300 transition">LinkedIn Profile</a>
              </div>
            </div>

            <button
              onClick={() => setShowContactModal(false)}
              className="mt-8 w-full py-4 bg-white/5 text-white/60 rounded-2xl text-sm font-bold hover:bg-white/10 transition border border-white/5"
            >
              Close
            </button>
          </div>
        </div>
      )}

      <MeetingSchedulerModal 
        isOpen={showScheduleModal} 
        onClose={() => setShowScheduleModal(false)} 
      />
    </div>
  );
}
