"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound, Mail } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { ErrorBanner } from "@/components/ui";
import { ApiError, api } from "@/lib/api/client";
import { useAuth } from "@/lib/store/authStore";

type LoginMode = "otp" | "password";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [mode, setMode] = useState<LoginMode>("otp");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  function validateEmail(): boolean {
    const valid =
      Boolean(email.trim()) &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!valid) {
      setFieldErrors((prev) => ({
        ...prev,
        email: "Enter a valid email address.",
      }));
      return false;
    }
    setFieldErrors((prev) => ({ ...prev, email: undefined }));
    return true;
  }

  async function handleOtpSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!validateEmail()) return;

    const cleanEmail = email.trim().toLowerCase();
    setSubmitting(true);
    try {
      await api.requestOtp({ email: cleanEmail });
      router.push(`/verify-otp?email=${encodeURIComponent(cleanEmail)}`);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : "Unable to send verification code right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const emailOk = validateEmail();
    const errors: { email?: string; password?: string } = {};
    if (!emailOk) errors.email = "Enter a valid email address.";
    if (!password) errors.password = "Enter your password.";
    setFieldErrors(errors);
    if (!emailOk || !password) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      router.push("/matches/demo");
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : "Unable to sign in right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Welcome Back"
      subtitle="Sign in to predict overs, join live chat, and track your leaderboard rank."
    >
      {/* Mode Toggle: Email OTP (default) | Password */}
      <div
        role="tablist"
        aria-label="Sign in method"
        className="mb-5 grid grid-cols-2 gap-1 rounded-full border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "otp"}
          onClick={() => {
            setMode("otp");
            setErrorMsg(null);
            setFieldErrors({});
          }}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-colors ${
            mode === "otp"
              ? "bg-[var(--color-emerald-dark)] text-white shadow-2xs"
              : "text-[var(--color-emerald-text)] hover:bg-white/60"
          }`}
        >
          <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Email OTP</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "password"}
          onClick={() => {
            setMode("password");
            setErrorMsg(null);
            setFieldErrors({});
          }}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full text-xs font-bold transition-colors ${
            mode === "password"
              ? "bg-[var(--color-emerald-dark)] text-white shadow-2xs"
              : "text-[var(--color-emerald-text)] hover:bg-white/60"
          }`}
        >
          <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Password</span>
        </button>
      </div>

      {mode === "otp" ? (
        <form
          onSubmit={(e) => void handleOtpSubmit(e)}
          className="space-y-4"
          noValidate
        >
          {errorMsg && <ErrorBanner message={errorMsg} />}

          <div>
            <label
              htmlFor="otp-login-email"
              className="mb-1 block text-xs font-bold text-[var(--color-text-primary)]"
            >
              Email Address
            </label>
            <input
              id="otp-login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-divider-strong)] bg-[var(--color-surface-subtle)] px-3.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)]"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-[11px] font-semibold text-[var(--color-live-red)]">
                {fieldErrors.email}
              </p>
            )}
            <p className="mt-1.5 text-[11px] text-[var(--color-text-secondary)]">
              We&apos;ll send a 6-digit login code valid for 10 minutes. New users
              are automatically registered as fans.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-full bg-[var(--color-emerald-dark)] text-sm font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {submitting ? "Sending Code..." : "Send 6-Digit OTP"}
          </button>

          <p className="pt-2 text-center text-xs text-[var(--color-text-secondary)]">
            Prefer a password?{" "}
            <Link
              href="/signup"
              className="font-bold text-[var(--color-emerald-text)] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </form>
      ) : (
        <form
          onSubmit={(e) => void handlePasswordSubmit(e)}
          className="space-y-4"
          noValidate
        >
          {errorMsg && <ErrorBanner message={errorMsg} />}

          <div>
            <label
              htmlFor="login-email"
              className="mb-1 block text-xs font-bold text-[var(--color-text-primary)]"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-divider-strong)] bg-[var(--color-surface-subtle)] px-3.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)]"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-[11px] font-semibold text-[var(--color-live-red)]">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="login-password"
                className="text-xs font-bold text-[var(--color-text-primary)]"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-[11px] font-semibold text-[var(--color-emerald-text)] hover:underline"
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-divider-strong)] bg-[var(--color-surface-subtle)] px-3.5 pr-11 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-[11px] font-semibold text-[var(--color-live-red)]">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-full bg-[var(--color-emerald-dark)] text-sm font-bold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {submitting ? "Signing In..." : "Sign In"}
          </button>

          <p className="pt-2 text-center text-xs text-[var(--color-text-secondary)]">
            New to Krickbuzz Live?{" "}
            <Link
              href="/signup"
              className="font-bold text-[var(--color-emerald-text)] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
