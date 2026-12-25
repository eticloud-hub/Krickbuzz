"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    setError(null);
    setSent(true);
  }

  return (
    <AuthShell
      title="Forgot Password"
      subtitle="Enter your registered email to receive a 4-digit verification code."
      backHref="/login"
      backLabel="Back to sign in"
      demoNotice
    >
      {sent ? (
        <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] p-5 text-center">
          <CheckCircle2
            className="mx-auto h-9 w-9 text-[var(--color-emerald-text)]"
            aria-hidden="true"
          />
          <h2 className="text-sm font-extrabold text-[var(--color-text-primary)]">
            Verification Code Sent (Demo)
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Use any 4-digit code (e.g. <strong>1234</strong>) on the next screen
            for <strong>{email}</strong>.
          </p>
          <button
            type="button"
            onClick={() => router.push("/verify-otp")}
            className="h-10 w-full rounded-full bg-[var(--color-emerald-dark)] text-xs font-bold text-white"
          >
            Continue to Verify OTP
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="forgot-email"
              className="mb-1 block text-xs font-bold text-[var(--color-text-primary)]"
            >
              Email Address
            </label>
            <input
              id="forgot-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-divider-strong)] bg-[var(--color-surface-subtle)] px-3.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)]"
            />
            {error && (
              <p className="mt-1 text-[11px] font-semibold text-[var(--color-live-red)]">
                {error}
              </p>
            )}
          </div>

          <button
            type="submit"
            className="h-11 w-full rounded-full bg-[var(--color-emerald-dark)] text-sm font-bold text-white hover:opacity-95"
          >
            Send 4-Digit Code
          </button>

          <p className="text-center text-xs text-[var(--color-text-secondary)]">
            Remembered it?{" "}
            <Link
              href="/login"
              className="font-bold text-[var(--color-emerald-text)] hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
