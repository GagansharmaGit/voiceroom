"use client";

import React, { useState, useEffect, useRef } from "react";
import { Socket } from "socket.io-client";

interface Reaction {
  emoji: string;
  userIds: string[];
}

interface Message {
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  timestamp: Date | string;
  isSystemMessage?: boolean;
  reactions?: Reaction[];
}

interface ChatProps {
  socket: Socket | null;
  roomCode: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  isVisible?: boolean;
}

export const ChatComponent: React.FC<ChatProps> = ({
  socket,
  roomCode,
  userId,
  userName,
  userAvatar,
  isVisible,
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  // Track content of messages we added optimistically so we can skip the server echo
  const pendingMsgContents = useRef<Set<string>>(new Set());

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Fetch chat history once on mount (when roomCode is known)
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
        if (!token) {
          setIsLoadingHistory(false);
          return;
        }
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_BACKEND_URL}/api/chat/${roomCode}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (!res.ok) {
          console.error("❌ [Chat] Failed to fetch chat history:", res.status);
          throw new Error("Failed to fetch chat");
        }
        const data = await res.json();
        console.log("💬 [Chat] Fetched history:", data.messages?.length || 0, "messages");
        if (data.messages) {
          setMessages(
            data.messages.map((m: Message) => ({
              ...m,
              timestamp: m.timestamp ? new Date(m.timestamp) : new Date(),
            }))
          );
        }
      } catch (err) {
        console.error("❌ [Chat] History fetch error:", err);
      } finally {
        setIsLoadingHistory(false);
      }
    };
    fetchHistory();
  }, [roomCode]);

  useEffect(() => {
    if (!socket) {
      console.warn("⚠️ [Chat] No socket provided to ChatComponent.");
      return;
    }

    console.log("🔌 [Chat] Setting up socket listeners for room:", roomCode);

    const onNewMessage = (message: Message) => {
      const content = message.content?.trim();
      // Skip the server echo for messages we already added optimistically
      if (content && pendingMsgContents.current.has(content)) {
        pendingMsgContents.current.delete(content);
        console.log("📩 [Chat] Skipping echo for optimistic message:", content.substring(0, 20));
        return;
      }
      console.log("📩 [Chat] New message received:", content?.substring(0, 20));
      setMessages((prev) => [
        ...prev,
        { ...message, timestamp: new Date(message.timestamp as string) },
      ]);
    };

    const onUserTyping = (data: { userName: string }) => {
      setTypingUsers((prev) => new Set([...prev, data.userName]));
    };

    const onUserStopTyping = (data: { userName: string }) => {
      setTypingUsers((prev) => {
        const newSet = new Set(prev);
        newSet.delete(data.userName);
        return newSet;
      });
    };

    const onReactionAdded = (data: { messageId: string; emoji: string; userId: string }) => {
      setMessages((prev) => {
        const next = [...prev];
        const msgIdx = next.findIndex(m => (m as any)._id === data.messageId || (m as any).id === data.messageId);
        if (msgIdx === -1) return prev;
        
        const msg = { ...next[msgIdx] };
        msg.reactions = msg.reactions ?? [];
        let r = msg.reactions.find((x) => x.emoji === data.emoji);
        if (!r) {
          r = { emoji: data.emoji, userIds: [] };
          msg.reactions.push(r);
        }
        if (!r.userIds.includes(data.userId)) r.userIds.push(data.userId);
        next[msgIdx] = msg;
        return next;
      });
    };

    const onReactionRemoved = (data: { messageId: string; emoji: string; userId: string }) => {
      setMessages((prev) => {
        const next = [...prev];
        const msgIdx = next.findIndex(m => (m as any)._id === data.messageId || (m as any).id === data.messageId);
        if (msgIdx === -1) return prev;

        const msg = { ...next[msgIdx] };
        if (!msg.reactions) return prev;
        const r = msg.reactions.find((x) => x.emoji === data.emoji);
        if (r) {
          r.userIds = r.userIds.filter((id) => id !== data.userId);
          if (r.userIds.length === 0) msg.reactions = msg.reactions.filter((x) => x.emoji !== data.emoji);
        }
        next[msgIdx] = msg;
        return next;
      });
    };

    socket.on("new-message", onNewMessage);
    socket.on("user-typing", onUserTyping);
    socket.on("user-stop-typing", onUserStopTyping);
    socket.on("reaction-added", onReactionAdded);
    socket.on("reaction-removed", onReactionRemoved);

    return () => {
      socket.off("new-message", onNewMessage);
      socket.off("user-typing", onUserTyping);
      socket.off("user-stop-typing", onUserStopTyping);
      socket.off("reaction-added", onReactionAdded);
      socket.off("reaction-removed", onReactionRemoved);
    };
  }, [socket, roomCode]);

  const handleSendMessage = () => {
    if (!inputValue.trim() || !socket) return;

    const msgContent = inputValue.trim();

    // Optimistically add the message to the UI immediately
    const optimisticMsg: Message = {
      userId,
      userName,
      content: msgContent,
      timestamp: new Date(),
      isSystemMessage: false,
      reactions: [],
    };
    // Track this content so we skip the server echo
    pendingMsgContents.current.add(msgContent);
    setMessages((prev) => [...prev, optimisticMsg]);

    socket.emit("send-message", {
      roomCode,
      userId,
      userName,
      userAvatar,
      content: msgContent,
    });

    setInputValue("");
    setIsTyping(false);
    socket.emit("stop-typing", { roomCode, userName });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);

    if (!isTyping && e.target.value.length > 0) {
      setIsTyping(true);
      socket?.emit("typing", { roomCode, userName });
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      socket?.emit("stop-typing", { roomCode, userName });
    }, 3000);
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const toggleReaction = (msgIdx: number, emoji: string) => {
    if (!socket) return;
    const msg = messages[msgIdx];
    const messageId = (msg as any)._id || (msg as any).id;
    if (!messageId) {
      console.warn("⚠️ [Chat] Cannot react to message without ID");
      return;
    }

    const r = msg?.reactions?.find((x) => x.emoji === emoji);
    const hasReacted = r?.userIds.includes(userId);
    if (hasReacted) {
      socket.emit("remove-reaction", { roomCode, messageId, emoji });
    } else {
      socket.emit("add-reaction", { roomCode, messageId, emoji });
    }
  };

  const formatTime = (date: Date | string) => {
    return new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const Avatar = ({ name }: { name: string }) => {
    const initial = (name || "?").charAt(0).toUpperCase();
    return (
      <div
        className="w-6 h-6 rounded-full shrink-0 grid place-items-center text-[10px] font-semibold"
        style={{
          background: "rgba(255,255,255,0.1)",
          border: "1px solid rgba(255,255,255,0.12)",
          color: "rgba(255,255,255,0.85)",
        }}
      >
        {initial}
      </div>
    );
  };

  return (
    <div
      className="flex flex-col h-full overflow-hidden rounded-xl"
      style={{
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.08)",
      }}
    >
      <div
        className="px-4 py-3 border-b shrink-0"
        style={{ borderColor: "rgba(255,255,255,0.06)" }}
      >
        <h3 className="font-semibold text-sm" style={{ color: "rgba(255,255,255,0.9)" }}>
          Chat
        </h3>
        <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.4)" }}>
          {messages.length} message{messages.length !== 1 ? "s" : ""}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 min-h-0">
        {isLoadingHistory ? (
          <div className="flex items-center justify-center h-24">
            <div
              className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white/80 animate-spin"
            />
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.35)" }}>
              No messages yet. Start a conversation!
            </p>
          </div>
        ) : (
          messages.map((message, idx) => (
            <div
              key={idx}
              className={`flex gap-2 ${
                message.isSystemMessage ? "justify-center" : "justify-start"
              }`}
            >
              {!message.isSystemMessage && <Avatar name={message.userName} />}
              <div
                className={`flex-1 rounded-lg px-3 py-2 ${
                  message.isSystemMessage
                    ? "text-xs"
                    : ""
                }`}
                style={{
                  background: message.isSystemMessage
                    ? "rgba(255,255,255,0.05)"
                    : "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.06)",
                }}
              >
                {!message.isSystemMessage && (
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-medium text-xs" style={{ color: "rgba(255,255,255,0.85)" }}>
                      {message.userName}
                    </span>
                    <span className="text-[10px]" style={{ color: "rgba(255,255,255,0.35)" }}>
                      {formatTime(message.timestamp)}
                    </span>
                  </div>
                )}
                <p className="text-sm whitespace-normal break-words" style={{ color: "rgba(255,255,255,0.8)" }}>
                  {message.content}
                </p>
                {!message.isSystemMessage && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {(message.reactions ?? []).map((r) => {
                      const hasReacted = r.userIds.includes(userId);
                      return (
                        <button
                          key={r.emoji}
                          onClick={() => toggleReaction(idx, r.emoji)}
                          className="px-2 py-0.5 rounded text-xs transition"
                          style={{
                            background: hasReacted ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.06)",
                            border: "1px solid rgba(255,255,255,0.1)",
                          }}
                        >
                          {r.emoji} {r.userIds.length > 0 && <span className="opacity-70">{r.userIds.length}</span>}
                        </button>
                      );
                    })}
                    {["👍", "❤️", "😂", "👏"].map((emoji) => {
                      const r = message.reactions?.find((x) => x.emoji === emoji);
                      if (r) return null;
                      return (
                        <button
                          key={emoji}
                          onClick={() => toggleReaction(idx, emoji)}
                          className="px-1.5 py-0.5 rounded text-xs opacity-50 hover:opacity-100 transition"
                        >
                          {emoji}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {typingUsers.size > 0 && (
          <div className="text-xs italic" style={{ color: "rgba(255,255,255,0.4)" }}>
            {Array.from(typingUsers).join(", ")} {typingUsers.size === 1 ? "is" : "are"} typing...
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div
        className="flex gap-2 p-3 border-t shrink-0"
        style={{ borderColor: "rgba(255,255,255,0.06)" }}
      >
        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyPress}
          placeholder="Type a message..."
          className="flex-1 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 transition"
          style={{
            background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.1)",
            color: "rgba(255,255,255,0.9)",
          }}
        />
        <button
          onClick={handleSendMessage}
          disabled={!inputValue.trim()}
          className="rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            background: "rgba(255,255,255,0.12)",
            border: "1px solid rgba(255,255,255,0.15)",
            color: "rgba(255,255,255,0.95)",
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
};

export default ChatComponent;
