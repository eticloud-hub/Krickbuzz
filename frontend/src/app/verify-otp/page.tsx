"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { ErrorBanner, LoadingSkeleton } from "@/components/ui";
import { ApiError, api } from "@/lib/api/client";
import { useAuth } from "@/lib/store/authStore";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { verifyOtp } = useAuth();

  const email = (searchParams.get("email") ?? "").trim().toLowerCase();

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [timer, setTimer] = useState(RESEND_SECONDS);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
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
    if (cleaned && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill("");
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i]!;
    }
    setDigits(next);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  }

  function handleKeyDown(
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email) {
      setErrorMsg("Missing email address. Please go back and request a new OTP.");
      return;
    }

    const code = digits.join("");
    if (code.length !== OTP_LENGTH) {
      setErrorMsg("Please enter all 6 digits of the verification code.");
      return;
    }

    setSubmitting(true);
    try {
      await verifyOtp({ email, otp: code });
      router.push("/matches/demo");
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 429) {
          setErrorMsg(
            err.message || "Too many attempts. Please request a new OTP."
          );
        } else {
          setErrorMsg(err.message || "Invalid OTP");
        }
      } else {
        setErrorMsg("Unable to verify code right now. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (!email || timer > 0 || resending) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setResending(true);
    try {
      const res = await api.requestOtp({ email });
      setDigits(Array(OTP_LENGTH).fill(""));
      setTimer(RESEND_SECONDS);
      setInfoMsg(res.message || "If the email is valid, a new OTP has been sent.");
      inputRefs.current[0]?.focus();
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : "Could not resend OTP. Please try again."
      );
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthShell
      title="Verify Email OTP"
      subtitle={
        email
          ? `Enter the 6-digit code sent to ${email}.`
          : "Enter the 6-digit verification code sent to your email."
      }
      backHref="/login"
      backLabel="Back to Login"
    >
      {!email ? (
        <div className="space-y-4 text-center">
          <ErrorBanner message="No email address provided. Please request a new login code." />
          <Link
            href="/login"
            className="inline-flex h-11 w-full items-center justify-center rounded-full bg-[var(--color-emerald-dark)] text-sm font-bold text-white"
          >
            Back to Login
          </Link>
        </div>
      ) : (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-5"
          noValidate
        >
          {errorMsg && <ErrorBanner message={errorMsg} />}

          {infoMsg && (
            <div
              role="status"
              className="rounded-[var(--radius-md)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3.5 py-2.5 text-center text-xs font-semibold text-[var(--color-emerald-text)]"
            >
              {infoMsg}
            </div>
          )}

          <fieldset>
            <legend className="sr-only">6-digit verification code</legend>
            <div className="flex justify-center gap-2 sm:gap-2.5">
              {digits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    inputRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={idx === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  aria-label={`Digit ${idx + 1}`}
                  value={digit}
                  onChange={(e) => updateDigit(idx, e.target.value)}
                  onPaste={handlePaste}
                  onKeyDown={(e) => handleKeyDown(idx, e)}
                  className="tabular-nums h-12 w-11 rounded-[var(--radius-md)] border border-[var(--color-divider-strong)] bg-[var(--color-surface-subtle)] text-center text-lg font-extrabold text-[var(--color-text-primary)] sm:h-14 sm:w-12 sm:text-xl"
                />
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-full bg-[var(--color-emerald-dark)] text-sm font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {submitting ? "Verifying..." : "Verify & Sign In"}
          </button>

          <div className="text-center text-xs text-[var(--color-text-secondary)]">
            {timer > 0 ? (
              <span className="tabular-nums">
                Resend code in <strong>{timer}s</strong>
              </span>
            ) : (
              <button
                type="button"
                disabled={resending}
                onClick={() => void handleResend()}
                className="font-bold text-[var(--color-emerald-text)] hover:underline disabled:opacity-60"
              >
                {resending ? "Sending..." : "Resend OTP"}
              </button>
            )}
          </div>
        </form>
      )}
    </AuthShell>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense
      fallback={
        <AuthShell title="Verify Email OTP" subtitle="Loading verification form...">
          <LoadingSkeleton variant="card" count={1} />
        </AuthShell>
      }
    >
      <VerifyOtpContent />
    </Suspense>
  );
}
