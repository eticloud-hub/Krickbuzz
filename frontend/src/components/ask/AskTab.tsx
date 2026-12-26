"use client";

import React, { useRef, useState, useSyncExternalStore } from "react";
import {
  CheckCircle2,
  Mic,
  MicOff,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { ApiError, api } from "@/lib/api/client";
import { useAuth } from "@/lib/store/authStore";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "@/components/ui";
import type { AskResponse } from "@/types/contract";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0?: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

interface QaHistoryItem {
  id: string;
  question: string;
  result: AskResponse;
}

const SUGGESTED_PROMPTS = [
  "Who is the top scorer?",
  "Current run rate?",
  "Most wickets?",
];

const emptySubscribe = () => () => {};

function getSpeechSupportSnapshot(): boolean {
  if (typeof window === "undefined") return true;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

export interface AskTabProps {
  matchId: string;
}

export function AskTab({ matchId }: AskTabProps) {
  const { token } = useAuth();
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [history, setHistory] = useState<QaHistoryItem[]>([]);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const speechSupported = useSyncExternalStore(
    emptySubscribe,
    getSpeechSupportSnapshot,
    () => true
  );

  async function submitQuestion(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    setErrorMsg(null);
    setLoading(true);
    try {
      const result = await api.askQuestion(matchId, { question: trimmed }, token);
      setHistory((prev) => [
        { id: `${Date.now()}`, question: trimmed, result },
        ...prev,
      ]);
      setQuestion("");
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : "Unable to answer that question right now."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleVoiceToggle() {
    setVoiceNotice(null);
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    if (!speechSupported) {
      setVoiceNotice(
        "Voice input isn't supported in this browser. Please type your question."
      );
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Recognition =
      win.SpeechRecognition ?? win.webkitSpeechRecognition;

    if (!Recognition) {
      setVoiceNotice(
        "Voice input isn't supported in this browser. Please type your question."
      );
      return;
    }

    try {
      const recognition = new Recognition();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const transcript = event.results[0]?.[0]?.transcript?.trim() ?? "";
        if (transcript) {
          setQuestion(transcript);
          setVoiceNotice(`Heard: "${transcript}" — asking now...`);
          void submitQuestion(transcript);
        }
      };
      recognition.onerror = () => {
        setListening(false);
        setVoiceNotice("Could not capture voice input. Please try typing.");
      };
      recognition.onend = () => {
        setListening(false);
      };
      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setVoiceNotice("Could not start microphone recognition.");
    }
  }

  return (
    <div className="space-y-4 p-3 sm:p-4">
      {/* Ask Input Box */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles
              className="h-4 w-4 text-[var(--color-emerald-text)]"
              aria-hidden="true"
            />
            <h2 className="text-sm font-extrabold text-[var(--color-text-primary)]">
              Ask Match AI
            </h2>
          </div>

          {listening && (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-live-red-bg)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--color-live-red)]"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 animate-ping rounded-full bg-[var(--color-live-red)]"
              />
              <span>Listening...</span>
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
          Answers are strictly grounded in live ball-by-ball match facts.
        </p>

        {/* Suggested Prompt Chips */}
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          {SUGGESTED_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void submitQuestion(prompt)}
              disabled={loading}
              className="shrink-0 rounded-full border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3 py-1.5 text-xs font-semibold text-[var(--color-emerald-text)] transition-colors hover:bg-[var(--color-emerald-dark)] hover:text-white disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitQuestion(question);
          }}
          className="mt-3 flex items-center gap-2"
        >
          <label htmlFor="ask-input" className="sr-only">
            Ask a question about this match
          </label>
          <input
            id="ask-input"
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about batters, bowlers, run rate..."
            className="h-10 min-w-0 flex-1 rounded-full border border-[var(--color-divider-strong)] bg-[var(--color-surface-subtle)] px-4 text-xs text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)]"
          />
          <button
            type="button"
            onClick={handleVoiceToggle}
            disabled={!speechSupported}
            title={
              !speechSupported
                ? "Speech recognition is not supported in this browser"
                : listening
                  ? "Stop listening"
                  : "Ask with your voice"
            }
            aria-label={
              !speechSupported
                ? "Voice input unavailable in this browser"
                : listening
                  ? "Stop voice input"
                  : "Start voice input"
            }
            aria-pressed={listening}
            className={`relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
              listening
                ? "border-[var(--color-live-red)] bg-[var(--color-live-red)] text-white"
                : "border-[var(--color-divider-strong)] bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] hover:border-[var(--color-emerald)]"
            }`}
          >
            {listening && (
              <span
                aria-hidden="true"
                className="absolute inset-0 animate-ping rounded-full bg-[var(--color-live-red)]/50"
              />
            )}
            {listening ? (
              <MicOff className="relative z-10 h-4 w-4" aria-hidden="true" />
            ) : (
              <Mic className="relative z-10 h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="h-10 shrink-0 rounded-full bg-[var(--color-emerald-dark)] px-4 text-xs font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-50"
          >
            {loading ? "Asking..." : "Ask"}
          </button>
        </form>

        {!speechSupported && (
          <p className="mt-2 text-[11px] font-medium text-[var(--color-text-secondary)]">
            Voice input isn&apos;t supported in this browser. You can type your
            question above.
          </p>
        )}

        {voiceNotice && speechSupported && (
          <p
            role="status"
            className="mt-2 text-[11px] font-semibold text-[var(--color-emerald-text)]"
          >
            {voiceNotice}
          </p>
        )}
      </section>

      {errorMsg && <ErrorBanner message={errorMsg} />}

      {loading && <LoadingSkeleton variant="card" count={1} />}

      {/* Answer History */}
      {history.length === 0 && !loading ? (
        <EmptyState
          icon={<Sparkles className="h-5 w-5" aria-hidden="true" />}
          title="Ask Anything About the Match"
          description="Tap one of the quick chips above, use the mic, or type your own question for a grounded answer."
        />
      ) : (
        <div className="space-y-3">
          {history.map((item) => (
            <article
              key={item.id}
              className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[var(--color-text-primary)]">
                  {item.question}
                </p>
                <div className="flex items-center gap-1.5">
                  {item.result.provider && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                        item.result.provider === "gemini"
                          ? "bg-[var(--color-navy-header)] text-[var(--color-emerald)]"
                          : "bg-[var(--color-surface-subtle)] text-[var(--color-text-secondary)]"
                      }`}
                    >
                      {item.result.provider === "gemini" ? "Gemini" : "Fallback"}
                    </span>
                  )}
                  {item.result.grounded ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-mint-band)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--color-emerald-text)]">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      <span>AI Grounded</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-warning-bg)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--color-warning-text)]">
                      <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                      <span>Refused</span>
                    </span>
                  )}
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                {item.result.answer}
              </p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
