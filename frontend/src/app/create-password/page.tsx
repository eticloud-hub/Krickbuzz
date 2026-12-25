"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";

export default function CreatePasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const hasLength = password.length >= 8;
  const hasNumber = /\d/.test(password);
  const matches = password.length > 0 && password === confirm;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!hasLength || !hasNumber) {
      setError("Use at least 8 characters and include at least 1 number.");
      return;
    }
    if (!matches) {
      setError("Passwords do not match.");
      return;
    }
    setError(null);
    setSaved(true);
  }

  return (
    <AuthShell
      title="Create Password"
      subtitle="Choose a strong password for your Krickbuzz Live account."
      backHref="/verify-otp"
      backLabel="Back"
      demoNotice
    >
      {saved ? (
        <div className="space-y-4 rounded-[var(--radius-lg)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] p-5 text-center">
          <CheckCircle2
            className="mx-auto h-9 w-9 text-[var(--color-emerald-text)]"
            aria-hidden="true"
          />
          <h2 className="text-sm font-extrabold text-[var(--color-text-primary)]">
            Password Updated (Demo)
          </h2>
          <p className="text-xs text-[var(--color-text-secondary)]">
            Your new password passed validation in this demo flow.
          </p>
          <button
            type="button"
            onClick={() => router.push("/reset-password")}
            className="h-10 w-full rounded-full bg-[var(--color-emerald-dark)] text-xs font-bold text-white"
          >
            Continue to Confirmation
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="new-password"
              className="mb-1 block text-xs font-bold text-[var(--color-text-primary)]"
            >
              New Password
            </label>
            <div className="relative">
              <input
                id="new-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-divider-strong)] bg-[var(--color-surface-subtle)] px-3.5 pr-11 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[var(--color-text-secondary)]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="confirm-password"
              className="mb-1 block text-xs font-bold text-[var(--color-text-primary)]"
            >
              Confirm Password
            </label>
            <input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter your password"
              className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-divider-strong)] bg-[var(--color-surface-subtle)] px-3.5 text-sm"
            />
          </div>

          <ul className="space-y-1 rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] p-3 text-[11px]">
            <li
              className={
                hasLength
                  ? "font-semibold text-[var(--color-emerald-text)]"
                  : "text-[var(--color-text-secondary)]"
              }
            >
              {hasLength ? "✓" : "•"} At least 8 characters
            </li>
            <li
              className={
                hasNumber
                  ? "font-semibold text-[var(--color-emerald-text)]"
                  : "text-[var(--color-text-secondary)]"
              }
            >
              {hasNumber ? "✓" : "•"} Contains at least 1 number
            </li>
            <li
              className={
                matches
                  ? "font-semibold text-[var(--color-emerald-text)]"
                  : "text-[var(--color-text-secondary)]"
              }
            >
              {matches ? "✓" : "•"} Both passwords match
            </li>
          </ul>

          {error && (
            <p className="text-[11px] font-semibold text-[var(--color-live-red)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="h-11 w-full rounded-full bg-[var(--color-emerald-dark)] text-sm font-bold text-white hover:opacity-95"
          >
            Save New Password
          </button>
        </form>
      )}
    </AuthShell>
  );
}
