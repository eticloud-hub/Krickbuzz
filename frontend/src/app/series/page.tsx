"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Star, Trophy } from "lucide-react";
import {
  AppHeader,
  BottomNav,
  EmptyState,
  ErrorBanner,
  LiveBadge,
  LoadingSkeleton,
  PillFilterStrip,
} from "@/components/ui";
import { catalogApi } from "@/lib/api/catalog";
import type { SeriesDetailData } from "@/lib/mock/showcaseData";

type SeriesFilter = "all" | "ongoing" | "upcoming" | "finished";

const FILTERS: readonly { key: SeriesFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "ongoing", label: "Ongoing" },
  { key: "upcoming", label: "Upcoming" },
  { key: "finished", label: "Finished" },
];

const FAV_KEY = "krikbuzz_fav_series_v1";
const favListeners = new Set<() => void>();

function subscribeFavs(cb: () => void) {
  favListeners.add(cb);
  return () => {
    favListeners.delete(cb);
  };
}

function readFavsRaw(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(FAV_KEY);
  } catch {
    return null;
  }
}

function persistFavs(next: string[]): void {
  window.localStorage.setItem(FAV_KEY, JSON.stringify(next));
  for (const listener of favListeners) listener();
}

export default function SeriesHubPage() {
  const router = useRouter();
  const [filter, setFilter] = useState<SeriesFilter>("all");
  const [seriesList, setSeriesList] = useState<SeriesDetailData[]>([]);
  const [loading, setLoading] = useState(true);
  const [optimisticFavOverrides, setOptimisticFavOverrides] = useState<
    Record<string, boolean>
  >({});
  const [favError, setFavError] = useState<string | null>(null);

  const favsRaw = useSyncExternalStore(subscribeFavs, readFavsRaw, () => null);
  const persistedFavorites = useMemo<string[]>(() => {
    if (!favsRaw) return [];
    try {
      const parsed = JSON.parse(favsRaw) as unknown;
      return Array.isArray(parsed)
        ? parsed.filter((x): x is string => typeof x === "string")
        : [];
    } catch {
      return [];
    }
  }, [favsRaw]);

  function isSeriesFavorite(id: string): boolean {
    if (id in optimisticFavOverrides) {
      return Boolean(optimisticFavOverrides[id]);
    }
    return persistedFavorites.includes(id);
  }

  function handleToggleFavorite(id: string) {
    setFavError(null);
    const prev = isSeriesFavorite(id);
    const next = !prev;

    // Optimistic flip immediately
    setOptimisticFavOverrides((map) => ({ ...map, [id]: next }));

    try {
      const nextList = next
        ? Array.from(new Set([...persistedFavorites, id]))
        : persistedFavorites.filter((item) => item !== id);
      persistFavs(nextList);
      setOptimisticFavOverrides((map) => {
        const copy = { ...map };
        delete copy[id];
        return copy;
      });
    } catch {
      // Roll back on failure
      setOptimisticFavOverrides((map) => {
        const copy = { ...map };
        delete copy[id];
        return copy;
      });
      setFavError("Could not update favorite status. Reverted change.");
    }
  }

  useEffect(() => {
    let cancelled = false;
    catalogApi.getSeriesList().then((list) => {
      if (cancelled) return;
      setSeriesList(list);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    return seriesList.filter((s) => {
      if (filter === "all") return true;
      if (filter === "ongoing") return s.status === "live";
      if (filter === "upcoming") return s.status === "upcoming";
      return s.status === "completed" || s.status === "abandoned";
    });
  }, [seriesList, filter]);

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <AppHeader
        title="Series"
        subtitle="Tours, leagues & tournaments"
        showSearch
        onSearch={() => router.push("/search")}
        showNotifications={false}
      />

      <PillFilterStrip
        items={FILTERS}
        activeKey={filter}
        onChange={setFilter}
        ariaLabel="Filter series by status"
      />

      <main className="flex-1 space-y-3 p-3 sm:p-4">
        {favError && <ErrorBanner tone="warning" message={favError} />}
        {loading ? (
          <LoadingSkeleton variant="card" count={3} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Trophy className="h-5 w-5" aria-hidden="true" />}
            title="No Series Found"
            description="Try switching the filter to view other tournaments."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((s) => {
            const isFav = isSeriesFavorite(s.id);
            return (
              <div
                key={s.id}
                className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5 transition-colors hover:border-[var(--color-emerald)]"
              >
                <Link href={`/series/${s.id}`} className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {s.status === "live" ? (
                      <LiveBadge label="ONGOING" />
                    ) : s.status === "upcoming" ? (
                      <span className="rounded-full bg-[var(--color-mint-band)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--color-emerald-text)]">
                        Upcoming
                      </span>
                    ) : (
                      <span className="rounded-full bg-[var(--color-surface-muted)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--color-text-primary)]">
                        Recently Finished
                      </span>
                    )}
                    <span className="text-[10px] font-bold uppercase text-[var(--color-text-secondary)]">
                      {s.formats.join(" / ")}
                    </span>
                  </div>
                  <h2 className="mt-2 truncate text-sm font-extrabold text-[var(--color-text-primary)]">
                    {s.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                    {s.startDate} to {s.endDate} • {s.matchCount} matches •{" "}
                    {s.hostCountry}
                  </p>
                </Link>

                <button
                  type="button"
                  onClick={() => handleToggleFavorite(s.id)}
                  aria-label={
                    isFav
                      ? `Remove ${s.name} from favorites`
                      : `Favorite ${s.name}`
                  }
                  aria-pressed={isFav}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-divider)] hover:bg-[var(--color-mint-band)]"
                >
                  <Star
                    className={`h-4 w-4 ${
                      isFav
                        ? "fill-[#D9A441] text-[#D9A441]"
                        : "text-[var(--color-text-secondary)]"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>
            );
          })}
          </div>
        )}
      </main>

      <BottomNav activeKey="series" />
    </div>
  );
}
