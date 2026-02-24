"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import styles from "./auth.module.css";

export default function AuthPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const fn = (e: MouseEvent) => setMouse({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", fn);
    return () => window.removeEventListener("mousemove", fn);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenFromQuery = params.get("token");
    const userIdFromQuery = params.get("userId");
    const redirectTarget = params.get("redirect") || "/dashboard";

    // If we've just come back from Google with fresh tokens
    if (tokenFromQuery && userIdFromQuery) {
      localStorage.setItem("authToken", tokenFromQuery);
      localStorage.setItem("userId", userIdFromQuery);
      router.push(redirectTarget);
      return;
    }

    // If user is already logged in and hits /auth (e.g. via back button),
    // send them to dashboard instead of showing sign-in again.
    const existingToken = localStorage.getItem("authToken");
    if (existingToken) {
      router.push("/dashboard");
    }
  }, [router]);

  const handleGoogleLogin = () => {
    setIsLoading(true);
    const params = new URLSearchParams(window.location.search);
    const redirectTarget = params.get("redirect") || "/dashboard";
    window.location.href = `${process.env.NEXT_PUBLIC_BACKEND_URL}/auth/google?redirect=${encodeURIComponent(
      redirectTarget
    )}`;
  };

  return (
    <>
      {/* Spotlight - dynamic inline styles needed for mouse tracking */}
      <div
        style={
          {
            position: "fixed",
            pointerEvents: "none",
            zIndex: 1,
            width: 700,
            height: 700,
            borderRadius: 9999,
            transform: "translate(-50%, -50%)",
            filter: "blur(4px)",
            left: `${mouse.x}px`,
            top: `${mouse.y}px`,
            background: `radial-gradient(circle at center, rgba(255, 255, 255, 0.065) 0%, rgba(180, 140, 255, 0.03) 30%, transparent 65%)`,
            transition: "left 0.07s ease-out, top 0.07s ease-out",
          } as React.CSSProperties
        }
      />

      {/* Background */}
      <div className={styles.noiseElement} />
      <div
        className={`${styles.driftOrb} ${styles.orbPurple} ${styles.orbElement}`}
      />

      {/* Main Container */}
      <div className={styles.mainContainer}>
        <div className={styles.cardWrapper}>
          <div className={styles.cardContainer}>
            {/* Surface light */}
            <div className={`${styles.cardLight} absolute pointer-events-none z-0`} />

            {/* Border rim */}
            <div className={`${styles.cardRim} absolute pointer-events-none z-0`} />

            {/* Content */}
            <div className="relative z-2">
              {/* Wordmark */}
              <div className={styles.wordmark}>
                <div className={styles.wordmarkIcon}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                    <line x1="12" y1="19" x2="12" y2="23" />
                    <line x1="8" y1="23" x2="16" y2="23" />
                  </svg>
                </div>
                <span className={styles.wordmarkText}>VoiceRoom</span>
              </div>

              {/* Heading */}
              <h1 className={`${styles.heading} ${styles.headingGradient}`}>Welcome back</h1>

              <p className={styles.subheading}>Sign in to continue your calls</p>

              {/* Buttons */}
              <div className="space-y-3">
                {/* Google Button */}
                <button
                  onClick={handleGoogleLogin}
                  disabled={isLoading}
                  className={`${styles.authBtn} ${styles.authButtonBase} ${styles.googleButton}`}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  Continue with Google
                </button>
              </div>

              {/* Footer */}
              <div className={styles.footer}>
                <div className={styles.divider} />
                <span className={styles.footerText}>End-to-end encrypted</span>
                <div className={styles.divider} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
