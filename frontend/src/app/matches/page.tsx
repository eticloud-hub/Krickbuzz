"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarX2 } from "lucide-react";
import {
  AppHeader,
  BottomNav,
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PillFilterStrip,
  UnderlineTabs,
} from "@/components/ui";
import { MatchCard } from "@/components/matches/MatchCard";
import { api } from "@/lib/api/client";
import {
  mergeWithDemoMatch,
  type CatalogMatch,
  type MatchCategory,
} from "@/lib/mock/catalogData";

type StatusTab = "live" | "upcoming" | "results";
type CategoryFilter = "all" | MatchCategory;

const STATUS_TABS = [
  { key: "live", label: "Live" },
  { key: "upcoming", label: "Upcoming" },
  { key: "results", label: "Results" },
] as const;

const CATEGORY_FILTERS: readonly { key: CategoryFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "international", label: "International" },
  { key: "league", label: "League" },
  { key: "domestic", label: "Domestic" },
  { key: "women", label: "Women" },
];

export default function MatchesHubPage() {
  const router = useRouter();
  const [statusTab, setStatusTab] = useState<StatusTab>("live");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [matches, setMatches] = useState<CatalogMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiWarning, setApiWarning] = useState<string | null>(null);

  const [reloadTick, setReloadTick] = useState(0);

  const retryLoad = useCallback(() => {
    setLoading(true);
    setApiWarning(null);
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let cancelled = false;

    api
      .listMatches()
      .then((response) => {
        if (cancelled) return;
        setMatches(mergeWithDemoMatch(response.matches ?? []));
        setApiWarning(null);
      })
      .catch(() => {
        if (cancelled) return;
        // Fall back cleanly to guaranteed demo + catalog matches while surfacing notice
        setMatches(mergeWithDemoMatch([]));
        setApiWarning(
          "Live API is unreachable right now. Showing featured demo & scheduled matches."
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  const filteredMatches = useMemo(() => {
    return matches.filter((match) => {
      const statusMatch =
        statusTab === "live"
          ? match.status === "live"
          : statusTab === "upcoming"
            ? match.status === "upcoming"
            : match.status === "completed" || match.status === "abandoned";

      const categoryMatch =
        categoryFilter === "all" || match.category === categoryFilter;

      return statusMatch && categoryMatch;
    });
  }, [matches, statusTab, categoryFilter]);

  const countsByStatus = useMemo(() => {
    const counts = { live: 0, upcoming: 0, results: 0 };
    for (const m of matches) {
      if (categoryFilter !== "all" && m.category !== categoryFilter) continue;
      if (m.status === "live") counts.live += 1;
      else if (m.status === "upcoming") counts.upcoming += 1;
      else counts.results += 1;
    }
    return counts;
  }, [matches, categoryFilter]);

  const tabsWithCounts = STATUS_TABS.map((tab) => ({
    ...tab,
    badge: countsByStatus[tab.key],
  }));

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <AppHeader
        title="Matches"
        subtitle="Real-time cricket match centre"
        showSearch
        onSearch={() => router.push("/search")}
        showNotifications={false}
      />

      <UnderlineTabs
        tabs={tabsWithCounts}
        activeKey={statusTab}
        onChange={setStatusTab}
        ariaLabel="Match status tabs"
        variant="light"
      />

      <PillFilterStrip
        items={CATEGORY_FILTERS}
        activeKey={categoryFilter}
        onChange={setCategoryFilter}
        ariaLabel="Filter matches by category"
      />

      <main className="flex-1 space-y-3 p-3 sm:p-4">
        {apiWarning && (
          <ErrorBanner
            tone="warning"
            message={apiWarning}
            onRetry={retryLoad}
          />
        )}

        {loading ? (
          <LoadingSkeleton variant="matchCard" count={3} />
        ) : filteredMatches.length === 0 ? (
          <EmptyState
            icon={<CalendarX2 className="h-5 w-5" aria-hidden="true" />}
            title="No Matches Found"
            description="No matches match the selected status and category filter right now."
            action={
              categoryFilter !== "all" ? (
                <button
                  type="button"
                  onClick={() => setCategoryFilter("all")}
                  className="rounded-full bg-[var(--color-emerald-dark)] px-4 py-1.5 text-xs font-bold text-white"
                >
                  Reset Filter
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredMatches.map((match) => (
              <MatchCard key={match.id} match={match} />
            ))}
          </div>
        )}
      </main>

      <BottomNav activeKey="matches" />
    </div>
  );
}
