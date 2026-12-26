"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bell,
  ChevronRight,
  Info,
  Newspaper,
  Share2,
  Star,
  TrendingUp,
  Trophy,
  User,
  Users,
} from "lucide-react";
import { AppHeader, BottomNav } from "@/components/ui";
import { useAuth } from "@/lib/store/authStore";
import {
  setWicketAlertsEnabled,
  useWicketAlerts,
} from "@/lib/store/notificationsStore";
import {
  subscribeToWicketPush,
  unsubscribeFromWicketPush,
} from "@/lib/utils/webPush";

export default function MoreMenuPage() {
  const { user, token, isAuthenticated, hydrated } = useAuth();
  const { enabled: wicketAlerts } = useWicketAlerts();
  const [pushBusy, setPushBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast(null), 3500);
  }

  async function handleToggleWicketPush() {
    if (pushBusy) return;
    const previous = wicketAlerts;
    const target = !previous;

    // Optimistic flip immediately
    setWicketAlertsEnabled(target);
    setPushBusy(true);
    try {
      const result = target
        ? await subscribeToWicketPush(token, "demo")
        : await unsubscribeFromWicketPush(token);
      if (!result.ok) {
        // Roll back on API/permission failure
        setWicketAlertsEnabled(previous);
      } else {
        setWicketAlertsEnabled(result.enabled);
      }
      showToast(result.message);
    } catch {
      setWicketAlertsEnabled(previous);
      showToast("Could not update push alert settings. Reverted.");
    } finally {
      setPushBusy(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <AppHeader
        title="More"
        subtitle="Rankings, teams, alerts & settings"
        showSearch={false}
        showNotifications={false}
      />

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 p-3 sm:p-4">
        {/* Auth / User Card */}
        {hydrated && isAuthenticated && user ? (
          <Link
            href="/profile"
            className="flex items-center gap-3.5 rounded-[var(--radius-lg)] bg-[var(--color-navy-header)] p-4 text-white"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-emerald)] text-sm font-extrabold text-[var(--color-navy-header)]">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold">{user.name}</p>
              <p className="truncate text-xs text-[var(--color-text-on-navy-muted)]">
                {user.email} • {user.role.toUpperCase()}
              </p>
            </div>
            <ChevronRight className="h-5 w-5 text-white/70" aria-hidden="true" />
          </Link>
        ) : (
          <section className="rounded-[var(--radius-lg)] bg-[var(--color-navy-header)] p-4 text-white">
            <h1 className="text-sm font-extrabold">Sign in to Krickbuzz Live</h1>
            <p className="mt-1 text-xs text-[var(--color-text-on-navy-muted)]">
              Unlock over predictions, live fan chat, and personalized alerts.
            </p>
            <div className="mt-3 flex gap-2">
              <Link
                href="/login"
                className="rounded-full bg-[var(--color-emerald)] px-4 py-1.5 text-xs font-extrabold text-[var(--color-navy-header)]"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className="rounded-full border border-white/25 px-4 py-1.5 text-xs font-bold text-white"
              >
                Register
              </Link>
            </div>
          </section>
        )}

        {/* Quick Tiles */}
        <section className="grid grid-cols-2 gap-2.5">
          <Link
            href="/rankings"
            className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] p-3.5 transition-colors hover:border-[var(--color-emerald)]"
          >
            <TrendingUp
              className="h-5 w-5 text-[var(--color-emerald-text)]"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-extrabold text-[var(--color-text-primary)]">
                ICC Ranking
              </p>
              <p className="text-[10px] text-[var(--color-text-secondary)]">
                Men &amp; Women tables
              </p>
            </div>
          </Link>

          <Link
            href="/profile"
            className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] p-3.5 transition-colors hover:border-[var(--color-emerald)]"
          >
            <User
              className="h-5 w-5 text-[var(--color-emerald-text)]"
              aria-hidden="true"
            />
            <div>
              <p className="text-xs font-extrabold text-[var(--color-text-primary)]">
                My Profile
              </p>
              <p className="text-[10px] text-[var(--color-text-secondary)]">
                Account &amp; stats
              </p>
            </div>
          </Link>
        </section>

        {/* Browse Links */}
        <section className="divide-y divide-[var(--color-divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
          {[
            { href: "/teams", label: "Teams", icon: Users },
            { href: "/series", label: "Series", icon: Trophy },
            { href: "/news", label: "Top News", icon: Newspaper },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between px-4 py-3 text-xs font-bold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)]"
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className="h-4 w-4 text-[var(--color-emerald-text)]"
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                <ChevronRight
                  className="h-4 w-4 text-[var(--color-text-secondary)]"
                  aria-hidden="true"
                />
              </Link>
            );
          })}

          {/* Notifications Row with Wicket Push Toggle */}
          <div className="flex items-center justify-between px-4 py-3 text-xs">
            <span className="flex items-center gap-3 font-bold text-[var(--color-text-primary)]">
              <Bell
                className="h-4 w-4 text-[var(--color-emerald-text)]"
                aria-hidden="true"
              />
              <span>Notifications (Wicket Push)</span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={wicketAlerts}
              disabled={pushBusy}
              aria-label="Toggle wicket push notifications"
              onClick={() => void handleToggleWicketPush()}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ${
                wicketAlerts
                  ? "bg-[var(--color-emerald-dark)]"
                  : "bg-[var(--color-divider-strong)]"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                  wicketAlerts ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </section>

        {/* App Utility Rows */}
        <section className="divide-y divide-[var(--color-divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
          <button
            type="button"
            onClick={() => showToast("Thanks for rating Krickbuzz Live! (demo)")}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)]"
          >
            <span className="flex items-center gap-3">
              <Star
                className="h-4 w-4 text-[#D9A441]"
                aria-hidden="true"
              />
              <span>Rate Us</span>
            </span>
            <ChevronRight className="h-4 w-4 text-[var(--color-text-secondary)]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => showToast("App link copied to clipboard! (demo)")}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)]"
          >
            <span className="flex items-center gap-3">
              <Share2
                className="h-4 w-4 text-[var(--color-info-teal-text)]"
                aria-hidden="true"
              />
              <span>Share App</span>
            </span>
            <ChevronRight className="h-4 w-4 text-[var(--color-text-secondary)]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => showToast("Krickbuzz Live v0.1.0 — Real-time Cricket Match Centre")}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-bold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)]"
          >
            <span className="flex items-center gap-3">
              <Info
                className="h-4 w-4 text-[var(--color-text-secondary)]"
                aria-hidden="true"
              />
              <span>About the App</span>
            </span>
            <span className="text-[11px] font-medium text-[var(--color-text-secondary)]">
              v0.1.0
            </span>
          </button>
        </section>

        {toast && (
          <div
            role="status"
            className="rounded-[var(--radius-md)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3.5 py-2 text-center text-xs font-semibold text-[var(--color-emerald-text)]"
          >
            {toast}
          </div>
        )}
      </main>

      <BottomNav activeKey="more" />
    </div>
  );
}
