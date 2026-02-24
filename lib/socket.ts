import { io } from "socket.io-client";

function getAuthToken(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("authToken") || "";
}

export const socket = io(process.env.NEXT_PUBLIC_BACKEND_URL!, {
  transports: ["websocket"],
  auth: {
    token: getAuthToken(),
  },
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});

/**
 * Dynamically updates the socket's auth token for future reconnection attempts.
 * If the socket is currently disconnected, this token will be used when it reconnects.
 */
export function updateSocketAuthToken(token: string) {
  const oldToken = (socket.auth as any)?.token;
  socket.auth = { token };

  if (token !== oldToken && socket.connected) {
    console.log("🔌 [Socket] Token changed, forcing reconnection to re-authenticate session...");
    socket.disconnect().connect();
  } else {
    console.log("🔌 [Socket] Auth token updated in socket.auth");
  }
}
