"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  LogOut,
  ShieldCheck,
  Trophy,
  User,
} from "lucide-react";
import {
  AppHeader,
  BottomNav,
  EmptyState,
  LoadingSkeleton,
} from "@/components/ui";
import { api } from "@/lib/api/client";
import { useAuth } from "@/lib/store/authStore";

interface UserPredictionStats {
  rank: number | null;
  points: number;
  exactHits: number;
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, token, isAuthenticated, isAdmin, hydrated, logout } = useAuth();
  const [statsState, setStatsState] = useState<{
    forUserId: string | null;
    stats: UserPredictionStats;
  }>({
    forUserId: null,
    stats: { rank: null, points: 0, exactHits: 0 },
  });

  useEffect(() => {
    if (!hydrated || !isAuthenticated || !user) return;
    let cancelled = false;
    const currentUserId = user.id;

    api
      .getLeaderboard("demo", token)
      .then((res) => {
        if (cancelled) return;
        const row = res.leaderboard?.find(
          (entry) => entry.userId === currentUserId
        );
        setStatsState({
          forUserId: currentUserId,
          stats: row
            ? { rank: row.rank, points: row.points, exactHits: row.exactHits }
            : { rank: null, points: 0, exactHits: 0 },
        });
      })
      .catch(() => {
        if (!cancelled) {
          setStatsState({
            forUserId: currentUserId,
            stats: { rank: null, points: 0, exactHits: 0 },
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hydrated, isAuthenticated, user, token]);

  const loadingStats = Boolean(
    isAuthenticated && user && statsState.forUserId !== user.id
  );
  const stats = statsState.stats;

  function handleLogout() {
    logout();
    router.push("/login");
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <AppHeader
        title="My Profile"
        showBack
        backFallback="/more"
        showSearch={false}
        showNotifications={false}
      />

      <main className="mx-auto w-full max-w-2xl flex-1 space-y-4 p-4">
        {!hydrated ? (
          <LoadingSkeleton variant="card" count={2} />
        ) : !isAuthenticated || !user ? (
          <EmptyState
            icon={<User className="h-5 w-5" aria-hidden="true" />}
            title="You're Browsing as a Guest"
            description="Sign in to view your profile, prediction stats, and live leaderboard rank."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link
                  href="/login"
                  className="rounded-full bg-[var(--color-emerald-dark)] px-5 py-2 text-xs font-bold text-white"
                >
                  Log In
                </Link>
                <Link
                  href="/signup"
                  className="rounded-full border border-[var(--color-divider-strong)] bg-white px-5 py-2 text-xs font-bold text-[var(--color-text-primary)]"
                >
                  Create Account
                </Link>
              </div>
            }
          />
        ) : (
          <>
            {/* User Identity Card */}
            <section className="flex items-center gap-3.5 rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--color-navy-header)] text-lg font-extrabold text-white">
                {user.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate text-base font-extrabold text-[var(--color-text-primary)]">
                    {user.name}
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      isAdmin
                        ? "bg-[var(--color-navy-header)] text-[var(--color-emerald)]"
                        : "bg-[var(--color-mint-band)] text-[var(--color-emerald-text)]"
                    }`}
                  >
                    {isAdmin && <ShieldCheck className="h-3 w-3" aria-hidden="true" />}
                    <span>{user.role}</span>
                  </span>
                </div>
                <p className="mt-0.5 truncate text-xs text-[var(--color-text-secondary)]">
                  {user.email}
                </p>
              </div>
            </section>

            {/* Prediction Stats Summary */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-4">
              <div className="mb-3 flex items-center gap-2">
                <Trophy
                  className="h-4 w-4 text-[var(--color-emerald-text)]"
                  aria-hidden="true"
                />
                <h2 className="text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  Prediction Stats (Demo Match)
                </h2>
              </div>

              {loadingStats ? (
                <LoadingSkeleton variant="text" count={2} />
              ) : (
                <div className="tabular-nums grid grid-cols-3 gap-2">
                  <div className="rounded-[var(--radius-md)] bg-[var(--color-mint-band)] p-3 text-center">
                    <p className="text-lg font-extrabold text-[var(--color-emerald-text)]">
                      {stats.rank !== null ? `#${stats.rank}` : "—"}
                    </p>
                    <p className="text-[10px] font-bold uppercase text-[var(--color-text-secondary)]">
                      Rank
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] p-3 text-center">
                    <p className="text-lg font-extrabold text-[var(--color-text-primary)]">
                      {stats.points}
                    </p>
                    <p className="text-[10px] font-bold uppercase text-[var(--color-text-secondary)]">
                      Points
                    </p>
                  </div>
                  <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] p-3 text-center">
                    <p className="text-lg font-extrabold text-[var(--color-text-primary)]">
                      {stats.exactHits}
                    </p>
                    <p className="text-[10px] font-bold uppercase text-[var(--color-text-secondary)]">
                      Exact Hits
                    </p>
                  </div>
                </div>
              )}
            </section>

            {/* Quick Links */}
            <section className="divide-y divide-[var(--color-divider)] overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
              <Link
                href="/matches/demo"
                className="flex items-center justify-between px-4 py-3 text-xs font-bold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)]"
              >
                <span>Open Live Match Centre</span>
                <ChevronRight className="h-4 w-4 text-[var(--color-text-secondary)]" aria-hidden="true" />
              </Link>
              <Link
                href="/matches"
                className="flex items-center justify-between px-4 py-3 text-xs font-bold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)]"
              >
                <span>Browse Matches Hub</span>
                <ChevronRight className="h-4 w-4 text-[var(--color-text-secondary)]" aria-hidden="true" />
              </Link>
              <Link
                href="/search"
                className="flex items-center justify-between px-4 py-3 text-xs font-bold text-[var(--color-text-primary)] hover:bg-[var(--color-surface-subtle)]"
              >
                <span>Global Search</span>
                <ChevronRight className="h-4 w-4 text-[var(--color-text-secondary)]" aria-hidden="true" />
              </Link>
            </section>

            {/* Red-tinted Log Out Button */}
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-[var(--color-live-red)]/30 bg-[var(--color-live-red-bg)] text-sm font-bold text-[var(--color-live-red)] transition-colors hover:bg-[var(--color-live-red)] hover:text-white"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Log Out</span>
            </button>
          </>
        )}
      </main>

      <BottomNav activeKey="more" />
    </div>
  );
}
