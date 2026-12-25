"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";

const RESEND_SECONDS = 30;

export default function VerifyOtpPage() {
  const router = useRouter();
  const [digits, setDigits] = useState(["", "", "", ""]);
  const [timer, setTimer] = useState(RESEND_SECONDS);
  const [error, setError] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (timer <= 0) return;
    const id = setInterval(() => {
      setTimer((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [timer]);

  function updateDigit(index: number, value: string) {
    const cleaned = value.replace(/\D/g, "").slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    if (cleaned && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const code = digits.join("");
    if (code.length !== 4) {
      setError("Please enter all 4 digits of the verification code.");
      return;
    }
    setError(null);
    setVerified(true);
  }

  return (
    <AuthShell
      title="Verify OTP"
      subtitle="Enter the 4-digit code sent to your email address."
      backHref="/forgot-password"
      backLabel="Back"
      demoNotice
    >
      {verified ? (
        <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] p-5 text-center">
          <CheckCircle2
            className="mx-auto h-9 w-9 text-[var(--color-emerald-text)]"
            aria-hidden="true"
          />
          <h2 className="text-sm font-extrabold text-[var(--color-text-primary)]">
            OTP Verified (Demo)
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Your demo verification succeeded. Proceed to set a new password.
          </p>
          <button
            type="button"
            onClick={() => router.push("/create-password")}
            className="h-10 w-full rounded-full bg-[var(--color-emerald-dark)] text-xs font-bold text-white"
          >
            Create New Password
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <fieldset>
            <legend className="sr-only">4-digit verification code</legend>
            <div className="flex justify-center gap-3">
              {digits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  aria-label={`Digit ${idx + 1}`}
                  value={digit}
                  onChange={(e) => updateDigit(idx, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  className="tabular-nums h-14 w-14 rounded-[var(--radius-md)] border border-[var(--color-divider-strong)] bg-[var(--color-surface-subtle)] text-center text-xl font-extrabold text-[var(--color-text-primary)]"
                />
              ))}
            </div>
          </fieldset>

          {error && (
            <p className="text-center text-[11px] font-semibold text-[var(--color-live-red)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="h-11 w-full rounded-full bg-[var(--color-emerald-dark)] text-sm font-bold text-white hover:opacity-95"
          >
            Verify Code
          </button>

          <div className="text-center text-xs text-[var(--color-text-secondary)]">
            {timer > 0 ? (
              <span className="tabular-nums">
                Resend code in <strong>{timer}s</strong>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDigits(["", "", "", ""]);
                  setTimer(RESEND_SECONDS);
                  inputRefs.current[0]?.focus();
                }}
                className="font-bold text-[var(--color-emerald-text)] hover:underline"
              >
                Resend OTP
              </button>
            )}
          </div>
        </form>
      )}
    </AuthShell>
  );
}
