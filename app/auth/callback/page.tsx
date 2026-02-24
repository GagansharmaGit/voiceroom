"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function AuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Get token and userId from URL parameters
    const token = searchParams.get("token");
    const userId = searchParams.get("userId");

    if (token && userId) {
      // Store in localStorage
      localStorage.setItem("authToken", token);
      localStorage.setItem("userId", userId);

      // Fetch user details to get the name
      const fetchUser = async () => {
        try {
          const response = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/auth/me`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          if (response.ok) {
            const userData = await response.json();
            if (userData.name) {
              localStorage.setItem("userName", userData.name);
            }
          }
        } catch (error) {
          console.error("Error fetching user data:", error);
        } finally {
          // Redirect to dashboard
          router.push("/dashboard");
        }
      };

      fetchUser();
    } else {
      // No token, redirect to auth page
      router.push("/auth");
    }
  }, [searchParams, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-white mb-4">Authenticating...</h1>
        <p className="text-gray-300">Please wait while we complete your login.</p>
        <div className="mt-8 flex justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
        </div>
      </div>
    </div>
  );
}
