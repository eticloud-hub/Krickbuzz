"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Clock, MessageSquare, Send, X } from "lucide-react";
import type { ChatMessage } from "@/types/contract";
import { ApiError, api } from "@/lib/api/client";
import { useAuth } from "@/lib/store/authStore";
import { EmptyState, ErrorBanner } from "@/components/ui";

const MAX_CHAT_LENGTH = 300;
const DEFAULT_COOLDOWN_SECONDS = 10;

interface OptimisticChatMessage extends ChatMessage {
  clientState: "pending" | "rejected";
  errorLabel?: string;
}

export interface ChatTabProps {
  matchId: string;
  messages: ChatMessage[];
  onMessageSent: (message: ChatMessage) => void;
}

export function ChatTab({ matchId, messages, onMessageSent }: ChatTabProps) {
  const { user, token, isAuthenticated } = useAuth();
  const [text, setText] = useState("");
  const [optimisticMessages, setOptimisticMessages] = useState<
    OptimisticChatMessage[]
  >([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorTone, setErrorTone] = useState<"error" | "warning">("error");
  const [cooldownSec, setCooldownSec] = useState(0);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSec]);

  function dismissOptimistic(tempId: string) {
    setOptimisticMessages((prev) => prev.filter((m) => m.id !== tempId));
  }

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || cooldownSec > 0) return;

    if (!isAuthenticated || !token || !user) {
      setErrorTone("warning");
      setErrorMsg("Please sign in to post in the live chat.");
      return;
    }

    if (trimmed.length > MAX_CHAT_LENGTH) {
      setErrorTone("error");
      setErrorMsg(`Message must be ${MAX_CHAT_LENGTH} characters or fewer.`);
      return;
    }

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const pendingMessage: OptimisticChatMessage = {
      id: tempId,
      matchId,
      user: { id: user.id, name: user.name },
      text: trimmed,
      createdAt: new Date().toISOString(),
      clientState: "pending",
    };

    // Optimistic append + instant input clear
    setErrorMsg(null);
    setOptimisticMessages((prev) => [...prev, pendingMessage]);
    setText("");

    try {
      const response = await api.sendChat(matchId, { text: trimmed }, token);
      const confirmed: ChatMessage = response.message ?? {
        id: response.id ?? `local-${Date.now()}`,
        matchId: response.matchId ?? matchId,
        user: response.user ?? {
          id: user.id,
          name: user.name,
        },
        text: response.text ?? trimmed,
        createdAt: response.createdAt ?? new Date().toISOString(),
      };

      // Swap optimistic message out for the confirmed server message
      setOptimisticMessages((prev) => prev.filter((m) => m.id !== tempId));
      onMessageSent(confirmed);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        const label = "Rate limited (429)";
        const message =
          "Slow down! You hit the rate limit (429). Please wait before sending another message.";
        setErrorTone("warning");
        setCooldownSec(DEFAULT_COOLDOWN_SECONDS);
        setErrorMsg(message);
        setOptimisticMessages((prev) =>
          prev.map((m) =>
            m.id === tempId
              ? { ...m, clientState: "rejected", errorLabel: label }
              : m
          )
        );
      } else if (err instanceof ApiError && err.status === 422) {
        const label = "Blocked by AI moderation (422)";
        const message =
          err.message ||
          "Message rejected by AI moderation (422). Please keep chat respectful.";
        setErrorTone("error");
        setErrorMsg(message);
        setOptimisticMessages((prev) =>
          prev.map((m) =>
            m.id === tempId
              ? { ...m, clientState: "rejected", errorLabel: label }
              : m
          )
        );
      } else {
        const label = "Failed to send";
        const message =
          err instanceof ApiError
            ? err.message
            : "Failed to send message. Please retry.";
        setErrorTone("error");
        setErrorMsg(message);
        setOptimisticMessages((prev) =>
          prev.map((m) =>
            m.id === tempId
              ? { ...m, clientState: "rejected", errorLabel: label }
              : m
          )
        );
      }
    }
  }

  const hasAnyMessages = messages.length > 0 || optimisticMessages.length > 0;

  return (
    <div className="flex flex-col gap-3 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3 py-1 text-[11px] font-bold text-[var(--color-emerald-text)]">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[var(--color-emerald-dark)]"
          />
          <span>AI-Moderated • 5 msg / 10s</span>
        </span>
      </div>

      {/* Message List */}
      <section
        aria-label="Live fan chat messages"
        className="min-h-[260px] max-h-[420px] space-y-2.5 overflow-y-auto rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5"
      >
        {!hasAnyMessages ? (
          <EmptyState
            icon={<MessageSquare className="h-5 w-5" aria-hidden="true" />}
            title="Start the Conversation"
            description="Cheer every boundary, react to wickets, and chat live with fans."
          />
        ) : (
          <>
            {messages.map((msg) => {
              const isMine = user?.id === msg.user.id;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-[var(--radius-lg)] border px-3 py-2 text-xs ${
                      isMine
                        ? "border-[var(--color-mint-border)] bg-[var(--color-mint-band)] text-[var(--color-text-primary)]"
                        : "border-[var(--color-divider)] bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)]"
                    }`}
                  >
                    <p className="font-extrabold text-[var(--color-emerald-text)]">
                      {msg.user.name}
                    </p>
                    <p className="mt-0.5 break-words leading-relaxed">
                      {msg.text}
                    </p>
                  </div>
                </div>
              );
            })}

            {optimisticMessages.map((msg) => {
              const isRejected = msg.clientState === "rejected";
              return (
                <div key={msg.id} className="flex flex-col items-end">
                  <div
                    className={`max-w-[85%] rounded-[var(--radius-lg)] border px-3 py-2 text-xs ${
                      isRejected
                        ? "border-[var(--color-live-red)]/40 bg-[var(--color-live-red-bg)] text-[#991026]"
                        : "border-[var(--color-mint-border)] bg-[var(--color-mint-band)]/70 text-[var(--color-text-primary)] opacity-80"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`font-extrabold ${
                          isRejected
                            ? "text-[var(--color-live-red)]"
                            : "text-[var(--color-emerald-text)]"
                        }`}
                      >
                        {msg.user.name}
                      </p>
                      {isRejected && (
                        <button
                          type="button"
                          onClick={() => dismissOptimistic(msg.id)}
                          aria-label="Dismiss rejected message"
                          className="rounded-full p-0.5 text-[var(--color-live-red)] hover:bg-black/5"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    <p className="mt-0.5 break-words leading-relaxed">
                      {msg.text}
                    </p>
                    <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold">
                      {isRejected ? (
                        <>
                          <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{msg.errorLabel}</span>
                        </>
                      ) : (
                        <>
                          <Clock className="h-3 w-3 shrink-0 animate-pulse" aria-hidden="true" />
                          <span>Sending...</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </>
        )}
      </section>

      {errorMsg && (
        <ErrorBanner
          tone={errorTone}
          message={
            cooldownSec > 0
              ? `${errorMsg} Cooldown: ${cooldownSec}s`
              : errorMsg
          }
        />
      )}

      {/* Composer */}
      {!isAuthenticated ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-lg)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3.5 py-3">
          <p className="text-xs font-semibold text-[var(--color-text-primary)]">
            Sign in to join the moderated live fan chat.
          </p>
          <Link
            href="/login"
            className="rounded-full bg-[var(--color-emerald-dark)] px-4 py-1.5 text-xs font-bold text-white"
          >
            Sign In
          </Link>
        </div>
      ) : (
        <form
          onSubmit={(e) => void handleSend(e)}
          className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-2.5"
        >
          <label htmlFor="chat-input" className="sr-only">
            Type your chat message
          </label>
          <div className="flex items-end gap-2">
            <textarea
              id="chat-input"
              rows={2}
              maxLength={MAX_CHAT_LENGTH}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Say something about this over..."
              className="min-h-[44px] flex-1 resize-none rounded-[var(--radius-md)] border border-[var(--color-divider)] bg-[var(--color-surface-subtle)] px-3 py-2 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)]"
            />
            <button
              type="submit"
              disabled={cooldownSec > 0 || !text.trim()}
              aria-label="Send message"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[var(--color-emerald-dark)] px-4 text-xs font-bold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{cooldownSec > 0 ? `${cooldownSec}s` : "Send"}</span>
            </button>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[10px] text-[var(--color-text-secondary)]">
            <span>AI moderation &amp; rate limiting enabled</span>
            <span className="tabular-nums font-semibold">
              {text.length}/{MAX_CHAT_LENGTH}
            </span>
          </div>
        </form>
      )}
    </div>
  );
}
