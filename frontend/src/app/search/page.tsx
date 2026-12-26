"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, Search, Trophy, User, Users, X } from "lucide-react";
import { BottomNav, EmptyState, LiveBadge, LoadingSkeleton } from "@/components/ui";
import { useDebounce } from "@/hooks/useDebounce";
import {
  mergeWithDemoMatch,
} from "@/lib/mock/catalogData";
import {
  SHOWCASE_PLAYERS,
  SHOWCASE_SERIES,
  SHOWCASE_TEAMS,
} from "@/lib/mock/showcaseData";

const RECENT_STORAGE_KEY = "krikbuzz_recent_searches_v1";
const DEFAULT_RECENTS = ["India vs Australia", "Virat Kohli", "Premier T20"];

const recentListeners = new Set<() => void>();

function emitRecents() {
  for (const listener of recentListeners) listener();
}

function subscribeRecents(cb: () => void) {
  recentListeners.add(cb);
  return () => {
    recentListeners.delete(cb);
  };
}

function readRecentsRaw(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(RECENT_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeRecents(items: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
  emitRecents();
}

export default function SearchPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const recentsRaw = useSyncExternalStore(
    subscribeRecents,
    readRecentsRaw,
    () => null
  );

  const recents = useMemo<string[]>(() => {
    if (!recentsRaw) return DEFAULT_RECENTS;
    try {
      const parsed = JSON.parse(recentsRaw) as unknown;
      return Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === "string")
        : DEFAULT_RECENTS;
    } catch {
      return DEFAULT_RECENTS;
    }
  }, [recentsRaw]);

  const allMatches = useMemo(() => mergeWithDemoMatch([]), []);
  const debouncedQuery = useDebounce(query, 300);
  const normalized = debouncedQuery.trim().toLowerCase();
  const isDebouncing =
    query.trim().length > 0 &&
    query.trim().toLowerCase() !== normalized;

  function commitRecent(term: string) {
    const clean = term.trim();
    if (!clean) return;
    const next = [
      clean,
      ...recents.filter((r) => r.toLowerCase() !== clean.toLowerCase()),
    ].slice(0, 6);
    writeRecents(next);
  }

  function removeRecent(term: string) {
    const next = recents.filter((r) => r !== term);
    writeRecents(next);
  }

  const results = useMemo(() => {
    if (!normalized) {
      return { matches: [], series: [], teams: [], players: [] };
    }
    return {
      matches: allMatches.filter(
        (m) =>
          m.title.toLowerCase().includes(normalized) ||
          (m.seriesName ?? "").toLowerCase().includes(normalized) ||
          (m.venue ?? "").toLowerCase().includes(normalized)
      ),
      series: SHOWCASE_SERIES.filter(
        (s) =>
          s.name.toLowerCase().includes(normalized) ||
          s.shortName.toLowerCase().includes(normalized)
      ),
      teams: SHOWCASE_TEAMS.filter(
        (t) =>
          t.name.toLowerCase().includes(normalized) ||
          t.shortName.toLowerCase().includes(normalized) ||
          t.teamGroup.toLowerCase().includes(normalized)
      ),
      players: SHOWCASE_PLAYERS.filter(
        (p) =>
          p.name.toLowerCase().includes(normalized) ||
          p.teamName.toLowerCase().includes(normalized)
      ),
    };
  }, [normalized, allMatches]);

  const totalResults =
    results.matches.length +
    results.series.length +
    results.teams.length +
    results.players.length;

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      {/* Dark Navy Search Header */}
      <header className="on-dark sticky top-0 z-40 bg-[var(--color-navy-header)] px-3 py-2.5 text-white shadow-sm sm:px-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            commitRecent(query);
          }}
          className="flex items-center gap-2"
        >
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                router.back();
              } else {
                router.push("/home");
              }
            }}
            aria-label="Go back"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/10"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="relative flex flex-1 items-center">
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-[var(--color-text-on-navy-muted)]"
              aria-hidden="true"
            />
            <label htmlFor="global-search" className="sr-only">
              Search matches, series, teams, or players
            </label>
            <input
              id="global-search"
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search matches, series, teams, players..."
              className="h-10 w-full rounded-full border border-white/15 bg-[var(--color-navy-surface)] pl-10 pr-9 text-xs text-white placeholder:text-[var(--color-text-on-navy-muted)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search query"
                className="absolute right-2 inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--color-text-on-navy-muted)] hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </form>
      </header>

      <main className="flex-1 space-y-4 p-3 sm:p-4">
        {isDebouncing ? (
          <section
            aria-live="polite"
            className="space-y-2.5 rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-4"
          >
            <p className="text-[11px] font-semibold text-[var(--color-text-secondary)]">
              Searching for &ldquo;{query.trim()}&rdquo;...
            </p>
            <LoadingSkeleton variant="row" count={3} />
          </section>
        ) : !normalized ? (
          <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h1 className="text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                Recent Searches
              </h1>
              {recents.length > 0 && (
                <button
                  type="button"
                  onClick={() => writeRecents([])}
                  className="text-[11px] font-semibold text-[var(--color-emerald-text)] hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>
            {recents.length === 0 ? (
              <EmptyState
                compact
                icon={<Clock className="h-4 w-4" aria-hidden="true" />}
                title="No Recent Searches"
                description='Try searching for "India", "Kohli", or "T20" above.'
              />
            ) : (
              <div className="flex flex-wrap gap-2">
                {recents.map((term) => (
                  <span
                    key={term}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] pl-3 pr-1.5 py-1 text-xs font-semibold text-[var(--color-emerald-text)]"
                  >
                    <button
                      type="button"
                      onClick={() => setQuery(term)}
                      className="hover:underline"
                    >
                      {term}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRecent(term)}
                      aria-label={`Remove ${term} from recent searches`}
                      className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-black/10"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </section>
        ) : totalResults === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" aria-hidden="true" />}
            title="No Results Found"
            description={`No matches, series, teams, or players matched "${debouncedQuery.trim()}".`}
            action={
              <button
                type="button"
                onClick={() => setQuery("")}
                className="rounded-full bg-[var(--color-emerald-dark)] px-4 py-1.5 text-xs font-bold text-white"
              >
                Clear Search
              </button>
            }
          />
        ) : (
          <>
            {results.matches.length > 0 && (
              <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
                <div className="border-b border-[var(--color-divider)] bg-[var(--color-mint-band)] px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
                  Matches ({results.matches.length})
                </div>
                <ul className="divide-y divide-[var(--color-divider)]">
                  {results.matches.map((match) => (
                    <li key={match.id}>
                      <Link
                        href={`/matches/${match.id}`}
                        onClick={() => commitRecent(match.title)}
                        className="flex items-center justify-between gap-2 px-3.5 py-3 hover:bg-[var(--color-surface-subtle)]"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[var(--color-text-primary)]">
                            {match.title}
                          </p>
                          <p className="truncate text-[11px] text-[var(--color-text-secondary)]">
                            {match.seriesName}
                          </p>
                        </div>
                        {match.status === "live" && <LiveBadge />}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results.series.length > 0 && (
              <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
                <div className="border-b border-[var(--color-divider)] bg-[var(--color-surface-subtle)] px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  Series ({results.series.length})
                </div>
                <ul className="divide-y divide-[var(--color-divider)]">
                  {results.series.map((s) => (
                    <li key={s.id}>
                      <Link
                        href={`/series/${s.id}`}
                        onClick={() => commitRecent(s.name)}
                        className="flex items-center gap-3 px-3.5 py-3 hover:bg-[var(--color-surface-subtle)]"
                      >
                        <Trophy className="h-4 w-4 shrink-0 text-[var(--color-emerald-text)]" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[var(--color-text-primary)]">
                            {s.name}
                          </p>
                          <p className="text-[11px] text-[var(--color-text-secondary)]">
                            {s.matchCount} matches • {s.formats.join(", ")}
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results.teams.length > 0 && (
              <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
                <div className="border-b border-[var(--color-divider)] bg-[var(--color-surface-subtle)] px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  Teams ({results.teams.length})
                </div>
                <ul className="divide-y divide-[var(--color-divider)]">
                  {results.teams.map((t) => (
                    <li key={t.id}>
                      <Link
                        href={`/teams/${t.id}`}
                        onClick={() => commitRecent(t.name)}
                        className="flex items-center justify-between gap-3 px-3.5 py-3 hover:bg-[var(--color-surface-subtle)]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Users className="h-4 w-4 shrink-0 text-[var(--color-info-teal-text)]" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-[var(--color-text-primary)]">
                              {t.name}{" "}
                              <span className="text-[var(--color-text-secondary)]">
                                ({t.shortName})
                              </span>
                            </p>
                            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                              {t.teamGroup === "ipl"
                                ? "IPL Franchise"
                                : t.teamGroup === "domestic"
                                  ? "Domestic • Ranji Trophy"
                                  : t.isAssociate
                                    ? "International • Associate"
                                    : "International"}
                              {t.hasWomensSquad ? " • Men & Women" : ""}
                            </p>
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {results.players.length > 0 && (
              <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
                <div className="border-b border-[var(--color-divider)] bg-[var(--color-surface-subtle)] px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  Players ({results.players.length})
                </div>
                <ul className="divide-y divide-[var(--color-divider)]">
                  {results.players.map((p) => (
                    <li key={p.id}>
                      <Link
                        href={`/players/${p.id}`}
                        onClick={() => commitRecent(p.name)}
                        className="flex items-center gap-3 px-3.5 py-3 hover:bg-[var(--color-surface-subtle)]"
                      >
                        <User className="h-4 w-4 shrink-0 text-[var(--color-emerald-text)]" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[var(--color-text-primary)]">
                            {p.name}
                          </p>
                          <p className="text-[11px] text-[var(--color-text-secondary)]">
                            {p.teamName} • {p.role.replace("_", " ")}
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </main>

      <BottomNav activeKey="home" />
    </div>
  );
}
