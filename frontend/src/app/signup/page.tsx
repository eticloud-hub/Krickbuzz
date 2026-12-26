"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { ErrorBanner } from "@/components/ui";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/lib/store/authStore";

export default function SignupPage() {
  const router = useRouter();
  const { signup } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
  }>({});

  function validate() {
    const errors: { name?: string; email?: string; password?: string } = {};
    if (name.trim().length < 2) {
      errors.name = "Please enter your full name (at least 2 characters).";
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Enter a valid email address.";
    }
    if (password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      await signup({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      router.push("/matches/demo");
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : "Unable to create account right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthShell
      title="Create Account"
      subtitle="Join Krickbuzz Live for real-time match predictions, fan chat, and alerts."
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4" noValidate>
        {errorMsg && <ErrorBanner message={errorMsg} />}

        <div>
          <label
            htmlFor="signup-name"
            className="mb-1 block text-xs font-bold text-[var(--color-text-primary)]"
          >
            Full Name
          </label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Morgan"
            className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-divider-strong)] bg-[var(--color-surface-subtle)] px-3.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)]"
          />
          {fieldErrors.name && (
            <p className="mt-1 text-[11px] font-semibold text-[var(--color-live-red)]">
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="signup-email"
            className="mb-1 block text-xs font-bold text-[var(--color-text-primary)]"
          >
            Email Address
          </label>
          <input
            id="signup-email"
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
          <label
            htmlFor="signup-password"
            className="mb-1 block text-xs font-bold text-[var(--color-text-primary)]"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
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
          {submitting ? "Creating Account..." : "Register"}
        </button>

        <p className="pt-2 text-center text-xs text-[var(--color-text-secondary)]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-bold text-[var(--color-emerald-text)] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
