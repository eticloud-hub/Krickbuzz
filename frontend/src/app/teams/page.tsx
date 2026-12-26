"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import {
  AppHeader,
  BottomNav,
  EmptyState,
  LoadingSkeleton,
  PillFilterStrip,
} from "@/components/ui";
import { EntityAvatar } from "@/components/ui/EntityAvatar";
import { catalogApi } from "@/lib/api/catalog";
import type { ExtendedTeamProfile } from "@/lib/mock/showcaseData";

type TeamFilter = "all" | "participating" | "international" | "ipl" | "domestic";

const FILTERS: readonly { key: TeamFilter; label: string }[] = [
  { key: "all", label: "All Teams" },
  { key: "participating", label: "Participating" },
  { key: "international", label: "International" },
  { key: "ipl", label: "IPL / Franchise" },
  { key: "domestic", label: "Domestic / Ranji" },
];

export default function TeamsGridPage() {
  const router = useRouter();
  const [filter, setFilter] = useState<TeamFilter>("all");
  const [teams, setTeams] = useState<ExtendedTeamProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    catalogApi.getTeams().then((list) => {
      if (cancelled) return;
      setTeams(list);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    return teams.filter((t) => {
      if (filter === "all") return true;
      if (filter === "participating") return Boolean(t.isParticipating);
      return t.teamGroup === filter;
    });
  }, [teams, filter]);

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <AppHeader
        title="Teams"
        subtitle={`${teams.length || 37} international, IPL & Ranji squads`}
        showBack
        onBack={() => router.push("/more")}
        showSearch
        onSearch={() => router.push("/search")}
        showNotifications={false}
      />

      <PillFilterStrip
        items={FILTERS}
        activeKey={filter}
        onChange={setFilter}
        ariaLabel="Filter teams"
      />

      <main className="flex-1 p-3 sm:p-4">
        {loading ? (
          <LoadingSkeleton variant="teamGrid" count={1} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" aria-hidden="true" />}
            title="No Teams Found"
            description="No teams match the selected category right now."
            action={
              <button
                type="button"
                onClick={() => setFilter("all")}
                className="rounded-full bg-[var(--color-emerald-dark)] px-4 py-1.5 text-xs font-bold text-white"
              >
                Reset Filter
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 md:grid-cols-5">
            {filtered.map((team) => (
              <Link
                key={team.id}
                href={`/teams/${team.id}`}
                className="relative flex min-w-0 flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-2.5 text-center transition-colors hover:border-[var(--color-emerald)] sm:p-3.5"
              >
                {team.hasWomensSquad && (
                  <span
                    title="Includes Women's squad"
                    className="absolute right-1.5 top-1.5 rounded-full bg-[var(--color-mint-band)] px-1.5 py-0.5 text-[8px] font-extrabold uppercase text-[var(--color-emerald-text)]"
                  >
                    M&amp;W
                  </span>
                )}
                <EntityAvatar
                  label={team.shortName}
                  color={team.accentColor}
                  size="lg"
                />
                <div className="min-w-0 w-full">
                  <p className="truncate text-xs font-extrabold text-[var(--color-text-primary)]">
                    {team.name}
                  </p>
                  <p className="text-[10px] font-semibold text-[var(--color-text-secondary)]">
                    {team.shortName}
                    {team.isAssociate ? " • Assoc." : ""}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <BottomNav activeKey="more" />
    </div>
  );
}
