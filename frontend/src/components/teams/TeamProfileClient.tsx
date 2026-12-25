"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Users } from "lucide-react";
import {
  AppHeader,
  BottomNav,
  EmptyState,
  UnderlineTabs,
} from "@/components/ui";
import { EntityAvatar } from "@/components/ui/EntityAvatar";
import { MatchCard } from "@/components/matches/MatchCard";
import type { CatalogMatch } from "@/lib/mock/catalogData";
import type {
  ExtendedPlayerProfile,
  ExtendedTeamProfile,
} from "@/lib/mock/showcaseData";
import type { MatchFormat } from "@/types/contract";
import type { NewsArticle } from "@/types/catalog";

type TeamTab = "overview" | "matches" | "players";

const TEAM_TABS = [
  { key: "overview", label: "Overview" },
  { key: "matches", label: "Matches" },
  { key: "players", label: "Players" },
] as const;

export interface TeamProfileClientProps {
  team: ExtendedTeamProfile;
  matches: CatalogMatch[];
  players: ExtendedPlayerProfile[];
  news: NewsArticle[];
}

export function TeamProfileClient({
  team,
  matches,
  players,
  news,
}: TeamProfileClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TeamTab>("overview");
  const [statFormat, setStatFormat] = useState<MatchFormat>("T20");
  const [matchMode, setMatchMode] = useState<"fixtures" | "results">("fixtures");

  const stats = team.formatStats[statFormat];
  const fixtures = matches.filter(
    (m) => m.status === "live" || m.status === "upcoming"
  );
  const results = matches.filter((m) => m.status === "completed");

  const groupedPlayers = [
    {
      label: "Batters",
      list: players.filter((p) => p.role === "batter" || p.role === "wicket_keeper"),
    },
    {
      label: "All-Rounders",
      list: players.filter((p) => p.role === "all_rounder"),
    },
    {
      label: "Bowlers",
      list: players.filter((p) => p.role === "bowler"),
    },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <AppHeader
        title={team.name}
        subtitle={team.homeGround ?? (team.isInternational ? "International Team" : "Franchise Team")}
        showBack
        onBack={() => router.push("/teams")}
        showSearch={false}
        showNotifications={false}
      />

      {/* Team Hero Band */}
      <section className="on-dark flex items-center gap-3.5 bg-[var(--color-navy-header)] px-4 pb-4 pt-1 text-white">
        <EntityAvatar label={team.shortName} color={team.accentColor} size="xl" />
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-extrabold">{team.name}</h1>
          <p className="text-xs text-[var(--color-text-on-navy-muted)]">
            Captain: <strong className="text-white">{team.captain ?? "TBD"}</strong> • Coach:{" "}
            <strong className="text-white">{team.coach ?? "TBD"}</strong>
          </p>
          {team.recentForm && (
            <div className="mt-2 flex items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase text-[var(--color-text-on-navy-muted)]">
                Form:
              </span>
              {team.recentForm.map((res, idx) => (
                <span
                  key={idx}
                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold ${
                    res === "W"
                      ? "bg-[var(--color-emerald)] text-[var(--color-navy-header)]"
                      : res === "L"
                        ? "bg-[var(--color-live-red)] text-white"
                        : "bg-white/20 text-white"
                  }`}
                >
                  {res}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      <UnderlineTabs
        tabs={TEAM_TABS}
        activeKey={tab}
        onChange={setTab}
        ariaLabel="Team profile tabs"
        variant="navy"
      />

      <main className="flex-1 space-y-4 p-3 sm:p-4">
        <div key={tab} className="tab-panel-enter space-y-4">
        {tab === "overview" && (
          <>
            {/* ICC Rankings Cards */}
            {team.ranking && (
              <section>
                <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  ICC Team Rankings
                </h2>
                <div className="grid grid-cols-3 gap-2">
                  {(["ODI", "T20", "TEST"] as const).map((fmt) => (
                    <div
                      key={fmt}
                      className="rounded-[var(--radius-lg)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] p-3 text-center"
                    >
                      <p className="text-[10px] font-bold uppercase text-[var(--color-emerald-text)]">
                        {fmt}
                      </p>
                      <p className="tabular-nums mt-1 text-xl font-extrabold text-[var(--color-navy-header)]">
                        #{team.ranking?.[fmt] ?? "—"}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Recent Match */}
            {matches[0] && (
              <section className="space-y-2">
                <h2 className="text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  Recent / Live Match
                </h2>
                <MatchCard match={matches[0]} />
              </section>
            )}

            {/* Team Statistics with Format Toggle */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  Team Statistics
                </h2>
                <div className="flex gap-1">
                  {(["ODI", "T20", "TEST"] as MatchFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      aria-pressed={statFormat === fmt}
                      onClick={() => setStatFormat(fmt)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        statFormat === fmt
                          ? "bg-[var(--color-navy-header)] text-white"
                          : "bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)]"
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>
              <div className="tabular-nums grid grid-cols-3 gap-2 text-center">
                <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] p-2.5">
                  <p className="text-sm font-extrabold">{stats.matches}</p>
                  <p className="text-[10px] text-[var(--color-text-secondary)]">Matches</p>
                </div>
                <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] p-2.5">
                  <p className="text-sm font-extrabold text-[var(--color-emerald-text)]">
                    {stats.winRate}
                  </p>
                  <p className="text-[10px] text-[var(--color-text-secondary)]">Win Rate</p>
                </div>
                <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] p-2.5">
                  <p className="text-sm font-extrabold">{stats.highestTotal}</p>
                  <p className="text-[10px] text-[var(--color-text-secondary)]">High Total</p>
                </div>
              </div>
            </section>

            {/* Support Staff */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
              <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                Support Staff
              </h2>
              <ul className="divide-y divide-[var(--color-divider)] text-xs">
                {team.supportStaff.map((staff) => (
                  <li key={staff.name} className="flex justify-between py-2 first:pt-0 last:pb-0">
                    <span className="font-bold text-[var(--color-text-primary)]">
                      {staff.name}
                    </span>
                    <span className="text-[var(--color-text-secondary)]">
                      {staff.role}
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            {/* News */}
            {news.length > 0 && (
              <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
                <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  Team News
                </h2>
                <ul className="divide-y divide-[var(--color-divider)]">
                  {news.slice(0, 2).map((n) => (
                    <li key={n.id} className="py-2 first:pt-0 last:pb-0">
                      <Link href="/news" className="text-xs font-bold text-[var(--color-text-primary)] hover:text-[var(--color-emerald-text)]">
                        {n.headline}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        {tab === "matches" && (
          <div className="space-y-3">
            <div className="flex gap-2 rounded-[var(--radius-lg)] bg-[var(--color-mint-band)] p-1.5">
              {(["fixtures", "results"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={matchMode === mode}
                  onClick={() => setMatchMode(mode)}
                  className={`flex-1 rounded-[var(--radius-md)] py-2 text-xs font-bold capitalize ${
                    matchMode === mode
                      ? "bg-[var(--color-emerald-dark)] text-white"
                      : "text-[var(--color-text-primary)]"
                  }`}
                >
                  {mode === "results" ? "Team Results" : "Fixtures"}
                </button>
              ))}
            </div>

            {(matchMode === "fixtures" ? fixtures : results).length === 0 ? (
              <EmptyState
                title={`No ${matchMode} listed`}
                description="Check back soon for updated fixtures and results."
              />
            ) : (
              (matchMode === "fixtures" ? fixtures : results).map((m) => (
                <MatchCard key={m.id} match={m} />
              ))
            )}
          </div>
        )}

        {tab === "players" &&
          (players.length === 0 ? (
            <EmptyState
              icon={<Users className="h-5 w-5" aria-hidden="true" />}
              title="Roster Updating"
              description="Player profiles for this squad are being synced."
            />
          ) : (
            <div className="space-y-3">
              {groupedPlayers.map(
                (group) =>
                  group.list.length > 0 && (
                    <section
                      key={group.label}
                      className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]"
                    >
                      <div className="border-b border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
                        {group.label}
                      </div>
                      <ul className="divide-y divide-[var(--color-divider)]">
                        {group.list.map((player) => (
                          <li key={player.id}>
                            <Link
                              href={`/players/${player.id}`}
                              className="flex items-center gap-3 px-3.5 py-3 hover:bg-[var(--color-surface-subtle)]"
                            >
                              <EntityAvatar
                                label={player.name}
                                color={team.accentColor}
                                size="md"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-extrabold text-[var(--color-text-primary)]">
                                  {player.name}
                                </p>
                                <p className="text-[11px] text-[var(--color-text-secondary)]">
                                  {player.battingStyle}
                                </p>
                              </div>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )
              )}
            </div>
          ))}
        </div>
      </main>

      <BottomNav activeKey="more" />
    </div>
  );
}
