"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Award, BarChart3, Trophy } from "lucide-react";
import {
  AppHeader,
  BottomNav,
  EmptyState,
  UnderlineTabs,
} from "@/components/ui";
import { EntityAvatar } from "@/components/ui/EntityAvatar";
import { MatchCard } from "@/components/matches/MatchCard";
import type {
  ExtendedTeamProfile,
  SeriesDetailData,
} from "@/lib/mock/showcaseData";
import type { MatchFormat } from "@/types/contract";

type DetailTab = "overview" | "matches" | "squads" | "table" | "stats";

const DETAIL_TABS = [
  { key: "overview", label: "Overview" },
  { key: "matches", label: "Matches" },
  { key: "squads", label: "Squads" },
  { key: "table", label: "Table" },
  { key: "stats", label: "Stats" },
] as const;

export interface SeriesDetailClientProps {
  series: SeriesDetailData;
  teams: ExtendedTeamProfile[];
}

export function SeriesDetailClient({ series, teams }: SeriesDetailClientProps) {
  const router = useRouter();
  const [tab, setTab] = useState<DetailTab>("overview");
  const [matchMode, setMatchMode] = useState<"fixtures" | "results">("fixtures");
  const [squadFormat, setSquadFormat] = useState<MatchFormat>(
    series.formats[0] ?? "T20"
  );

  const participatingTeams = teams.filter((t) =>
    series.participatingTeamIds.includes(t.id)
  );
  const fixtures = series.matches.filter(
    (m) => m.status === "live" || m.status === "upcoming"
  );
  const results = series.matches.filter((m) => m.status === "completed");
  const squadTeams = series.squads[squadFormat] ?? [];

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <AppHeader
        title={series.name}
        subtitle={`${series.formatLabel} • ${series.hostCountry}`}
        showBack
        onBack={() => router.push("/series")}
        showSearch={false}
        showNotifications={false}
      />

      <UnderlineTabs
        tabs={DETAIL_TABS}
        activeKey={tab}
        onChange={setTab}
        ariaLabel="Series detail tabs"
        variant="navy"
      />

      <main className="flex-1 space-y-4 p-3 sm:p-4">
        <div key={tab} className="tab-panel-enter space-y-4">
        {tab === "overview" && (
          <>
            {/* Key Tournament Meta */}
            <section className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
                <p className="text-[10px] font-bold uppercase text-[var(--color-text-secondary)]">
                  Title Holder
                </p>
                <p className="mt-1 text-xs font-extrabold text-[var(--color-text-primary)]">
                  {series.titleHolder}
                </p>
              </div>
              <div className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
                <p className="text-[10px] font-bold uppercase text-[var(--color-text-secondary)]">
                  Host
                </p>
                <p className="mt-1 text-xs font-extrabold text-[var(--color-text-primary)]">
                  {series.host}
                </p>
              </div>
            </section>

            {/* Player of the Series */}
            {series.playerOfTheSeries && (
              <Link
                href={`/players/${series.playerOfTheSeries.playerId}`}
                className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] p-3.5"
              >
                <EntityAvatar
                  label={series.playerOfTheSeries.name}
                  color="#008A3D"
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Player of the Series</span>
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold text-[var(--color-text-primary)]">
                    {series.playerOfTheSeries.name} (
                    {series.playerOfTheSeries.teamShortName})
                  </p>
                  <p className="tabular-nums text-xs text-[var(--color-text-secondary)]">
                    {series.playerOfTheSeries.summary}
                  </p>
                </div>
              </Link>
            )}

            {/* Participating Teams Grid */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
              <h2 className="mb-3 text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                Participating Teams
              </h2>
              <div className="grid grid-cols-3 gap-2.5">
                {participatingTeams.map((team) => (
                  <Link
                    key={team.id}
                    href={`/teams/${team.id}`}
                    className="flex flex-col items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-divider)] bg-[var(--color-surface-subtle)] p-3 text-center hover:border-[var(--color-emerald)]"
                  >
                    <EntityAvatar
                      label={team.shortName}
                      color={team.accentColor}
                      size="md"
                    />
                    <span className="truncate text-[11px] font-bold text-[var(--color-text-primary)]">
                      {team.name}
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            {/* Tournament Details */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
              <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                Tournament Details
              </h2>
              <dl className="divide-y divide-[var(--color-divider)] text-xs">
                <div className="flex justify-between py-2">
                  <dt className="text-[var(--color-text-secondary)]">Dates</dt>
                  <dd className="tabular-nums font-bold">
                    {series.startDate} – {series.endDate}
                  </dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[var(--color-text-secondary)]">Format</dt>
                  <dd className="font-bold">{series.formatLabel}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[var(--color-text-secondary)]">
                    Total Matches
                  </dt>
                  <dd className="tabular-nums font-bold">{series.matchCount}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[var(--color-text-secondary)]">
                    Prize Pool
                  </dt>
                  <dd className="font-bold text-[var(--color-emerald-text)]">
                    {series.prizePool}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Upcoming Preview */}
            {fixtures.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  Featured Matches
                </h2>
                {fixtures.slice(0, 2).map((m) => (
                  <MatchCard key={m.id} match={m} />
                ))}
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
                  {mode}
                </button>
              ))}
            </div>

            {(matchMode === "fixtures" ? fixtures : results).length === 0 ? (
              <EmptyState
                title={`No ${matchMode} available`}
                description="Check back once matches are scheduled or completed."
              />
            ) : (
              (matchMode === "fixtures" ? fixtures : results).map((m) => (
                <MatchCard key={m.id} match={m} />
              ))
            )}
          </div>
        )}

        {tab === "squads" && (
          <div className="space-y-3">
            <div className="flex gap-2">
              {(["ODI", "T20", "TEST"] as MatchFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  aria-pressed={squadFormat === fmt}
                  onClick={() => setSquadFormat(fmt)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    squadFormat === fmt
                      ? "bg-[var(--color-navy-header)] text-white"
                      : "border border-[var(--color-divider-strong)] bg-white text-[var(--color-text-primary)]"
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>

            {squadTeams.length === 0 ? (
              <EmptyState
                title={`No ${squadFormat} squads announced`}
                description="Switch format above to view announced squads."
              />
            ) : (
              squadTeams.map((sq) => {
                const groups = [
                  {
                    title: "Batsman",
                    list: sq.players.filter((p) => p.role === "batter" || p.role === "wicket_keeper"),
                  },
                  {
                    title: "All-Rounder",
                    list: sq.players.filter((p) => p.role === "all_rounder"),
                  },
                  {
                    title: "Bowlers",
                    list: sq.players.filter((p) => p.role === "bowler"),
                  },
                ];

                return (
                  <section
                    key={sq.teamId}
                    className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]"
                  >
                    <div className="border-b border-[var(--color-divider)] bg-[var(--color-navy-header)] px-3.5 py-2 text-xs font-extrabold text-white">
                      {sq.teamName}
                    </div>
                    <div className="space-y-3 p-3.5">
                      {groups.map(
                        (g) =>
                          g.list.length > 0 && (
                            <div key={g.title}>
                              <h3 className="mb-1.5 text-[10px] font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
                                {g.title}
                              </h3>
                              <div className="space-y-1.5">
                                {g.list.map((p) => (
                                  <Link
                                    key={p.id}
                                    href={`/players/${p.id}`}
                                    className="flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-divider)] bg-[var(--color-surface-subtle)] p-2 hover:border-[var(--color-emerald)]"
                                  >
                                    <EntityAvatar
                                      label={p.name}
                                      color="#1D3557"
                                      size="sm"
                                    />
                                    <span className="text-xs font-bold text-[var(--color-text-primary)]">
                                      {p.name}
                                    </span>
                                  </Link>
                                ))}
                              </div>
                            </div>
                          )
                      )}
                    </div>
                  </section>
                );
              })
            )}
          </div>
        )}

        {tab === "table" && (
          <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
            <div className="border-b border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
              Points Table
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-[320px] w-full text-left text-xs">
                <thead className="border-b border-[var(--color-divider)] bg-[var(--color-surface-subtle)] text-[10px] font-bold uppercase text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-3.5 py-2">Team</th>
                    <th className="px-2 py-2 text-right">M</th>
                    <th className="px-2 py-2 text-right">W</th>
                    <th className="px-2 py-2 text-right">L</th>
                    <th className="px-2 py-2 text-right">N/R</th>
                    <th className="px-3.5 py-2 text-right">PTS</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums divide-y divide-[var(--color-divider)]">
                  {series.pointsTable.map((row) => (
                    <tr key={row.teamId}>
                      <td className="px-3.5 py-2.5 font-bold text-[var(--color-text-primary)]">
                        {row.position}. {row.teamName}
                        {row.qualified && (
                          <span className="ml-1.5 rounded bg-[var(--color-mint-band)] px-1 py-0.5 text-[9px] font-extrabold text-[var(--color-emerald-text)]">
                            Q
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-right">{row.played}</td>
                      <td className="px-2 py-2.5 text-right">{row.won}</td>
                      <td className="px-2 py-2.5 text-right">{row.lost}</td>
                      <td className="px-2 py-2.5 text-right">{row.noResult}</td>
                      <td className="px-3.5 py-2.5 text-right font-extrabold text-[var(--color-emerald-text)]">
                        {row.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "stats" && (
          <div className="space-y-3">
            {[
              { title: "Most Runs", rows: series.stats.mostRuns },
              { title: "Most Wickets", rows: series.stats.mostWickets },
              { title: "Highest Score", rows: series.stats.highestScore },
              { title: "Best Figures", rows: series.stats.bestFigures },
            ].map((section) => (
              <section
                key={section.title}
                className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]"
              >
                <div className="flex items-center gap-2 border-b border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{section.title}</span>
                </div>
                {section.rows.length === 0 ? (
                  <div className="p-3.5">
                    <EmptyState
                      compact
                      icon={<BarChart3 className="h-4 w-4" aria-hidden="true" />}
                      title={`No ${section.title} Yet`}
                      description="Leaderboards update once matches in this series are played."
                    />
                  </div>
                ) : (
                  <ul className="divide-y divide-[var(--color-divider)]">
                    {section.rows.map((r, idx) => (
                      <li key={`${section.title}-${r.playerId}-${idx}`}>
                        <Link
                          href={`/players/${r.playerId}`}
                          className="flex items-center justify-between gap-2 px-3.5 py-2.5 hover:bg-[var(--color-surface-subtle)]"
                        >
                          <div>
                            <p className="text-xs font-bold text-[var(--color-text-primary)]">
                              {idx + 1}. {r.name}{" "}
                              <span className="text-[var(--color-text-secondary)]">
                                ({r.team})
                              </span>
                            </p>
                            <p className="text-[11px] text-[var(--color-text-secondary)]">
                              {r.sub}
                            </p>
                          </div>
                          <span className="tabular-nums text-sm font-extrabold text-[var(--color-emerald-text)]">
                            {r.value}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        )}
        </div>
      </main>

      <BottomNav activeKey="series" />
    </div>
  );
}
