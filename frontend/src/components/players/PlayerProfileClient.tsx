"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AppHeader, BottomNav, UnderlineTabs } from "@/components/ui";
import { EntityAvatar } from "@/components/ui/EntityAvatar";
import type {
  ExtendedPlayerProfile,
  ExtendedTeamProfile,
} from "@/lib/mock/showcaseData";
import type { MatchFormat } from "@/types/contract";

type PlayerTab = "overview" | "stats" | "info";

const PLAYER_TABS = [
  { key: "overview", label: "Overview" },
  { key: "stats", label: "Career Stats" },
  { key: "info", label: "Player Info" },
] as const;

export interface PlayerProfileClientProps {
  player: ExtendedPlayerProfile;
  featuredTeams: ExtendedTeamProfile[];
}

export function PlayerProfileClient({
  player,
  featuredTeams,
}: PlayerProfileClientProps) {
  const [tab, setTab] = useState<PlayerTab>("overview");
  const [format, setFormat] = useState<MatchFormat>("ODI");

  const stats = player.careerStats[format];

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <AppHeader
        title={player.name}
        subtitle={`${player.teamName} • ${player.role.replace("_", " ")}`}
        showBack
        backFallback="/teams"
        showSearch={false}
        showNotifications={false}
      />

      {/* Player Hero */}
      <section className="on-dark flex items-center gap-3.5 bg-[var(--color-navy-header)] px-4 pb-4 pt-1 text-white">
        <EntityAvatar label={player.name} color="#008A3D" size="xl" />
        <div>
          <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide">
            #{player.jerseyNumber} • {player.role.replace("_", " ")}
          </span>
          <h1 className="mt-1.5 text-lg font-extrabold">{player.name}</h1>
          <p className="text-xs text-[var(--color-text-on-navy-muted)]">
            {player.teamName} • {player.battingStyle}
          </p>
        </div>
      </section>

      <UnderlineTabs
        tabs={PLAYER_TABS}
        activeKey={tab}
        onChange={setTab}
        ariaLabel="Player profile tabs"
        variant="navy"
      />

      <main className="flex-1 space-y-4 p-3 sm:p-4">
        {tab === "overview" && (
          <>
            {/* ICC Rankings */}
            <section>
              <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                ICC Rankings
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
                      #{player.rankings[fmt] ?? "—"}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Career Snapshot */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
              <h2 className="mb-2.5 text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                ODI Career Snapshot
              </h2>
              <div className="tabular-nums grid grid-cols-4 gap-2 text-center">
                {[
                  { label: "Matches", val: player.careerStats.ODI.batting.matches },
                  { label: "Runs", val: player.careerStats.ODI.batting.runs.toLocaleString() },
                  { label: "Avg", val: player.careerStats.ODI.batting.average },
                  { label: "Wickets", val: player.careerStats.ODI.bowling.wickets },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] p-2.5"
                  >
                    <p className="text-sm font-extrabold text-[var(--color-text-primary)]">
                      {item.val}
                    </p>
                    <p className="text-[10px] text-[var(--color-text-secondary)]">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Featured Teams */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
              <h2 className="mb-2.5 text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                Featured Teams
              </h2>
              <div className="flex flex-wrap gap-2">
                {featuredTeams.map((team) => (
                  <Link
                    key={team.id}
                    href={`/teams/${team.id}`}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--color-divider)] bg-[var(--color-surface-subtle)] py-1 pl-1 pr-3 text-xs font-bold hover:border-[var(--color-emerald)]"
                  >
                    <EntityAvatar
                      label={team.shortName}
                      color={team.accentColor}
                      size="sm"
                    />
                    <span>{team.name}</span>
                  </Link>
                ))}
              </div>
            </section>

            {/* Personal Info Quick Card */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
              <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                Personal Info
              </h2>
              <dl className="divide-y divide-[var(--color-divider)] text-xs">
                <div className="flex justify-between py-2">
                  <dt className="text-[var(--color-text-secondary)]">Born</dt>
                  <dd className="font-bold">{player.born}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[var(--color-text-secondary)]">Birthplace</dt>
                  <dd className="font-bold">{player.birthPlace}</dd>
                </div>
                <div className="flex justify-between py-2">
                  <dt className="text-[var(--color-text-secondary)]">Bowling</dt>
                  <dd className="font-bold">{player.bowlingStyle}</dd>
                </div>
              </dl>
            </section>
          </>
        )}

        {tab === "stats" && (
          <div className="space-y-4">
            <div className="flex gap-2">
              {(["ODI", "T20", "TEST"] as MatchFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  aria-pressed={format === fmt}
                  onClick={() => setFormat(fmt)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                    format === fmt
                      ? "bg-[var(--color-emerald-dark)] text-white"
                      : "border border-[var(--color-divider-strong)] bg-white text-[var(--color-text-primary)]"
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>

            {/* Batting Grid */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
              <h2 className="mb-3 text-xs font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
                {format} Batting
              </h2>
              <div className="tabular-nums grid grid-cols-4 gap-2 text-center">
                {[
                  { label: "Mat", value: stats.batting.matches },
                  { label: "Inns", value: stats.batting.innings },
                  { label: "Runs", value: stats.batting.runs.toLocaleString() },
                  { label: "HS", value: stats.batting.highScore },
                  { label: "Avg", value: stats.batting.average },
                  { label: "SR", value: stats.batting.strikeRate },
                  { label: "100s", value: stats.batting.hundreds },
                  { label: "50s", value: stats.batting.fifties },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] p-2.5"
                  >
                    <p className="text-sm font-extrabold text-[var(--color-text-primary)]">
                      {c.value}
                    </p>
                    <p className="text-[10px] text-[var(--color-text-secondary)]">
                      {c.label}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Bowling Grid */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
              <h2 className="mb-3 text-xs font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
                {format} Bowling
              </h2>
              <div className="tabular-nums grid grid-cols-5 gap-2 text-center">
                {[
                  { label: "Inns", value: stats.bowling.innings },
                  { label: "Wkts", value: stats.bowling.wickets },
                  { label: "Econ", value: stats.bowling.economy },
                  { label: "Avg", value: stats.bowling.average },
                  { label: "BBI", value: stats.bowling.best },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="rounded-[var(--radius-md)] bg-[var(--color-surface-subtle)] p-2"
                  >
                    <p className="text-xs font-extrabold text-[var(--color-text-primary)]">
                      {c.value}
                    </p>
                    <p className="text-[10px] text-[var(--color-text-secondary)]">
                      {c.label}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {tab === "info" && (
          <div className="space-y-4">
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-4">
              <h2 className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                Biography
              </h2>
              <p className="text-xs leading-relaxed text-[var(--color-text-primary)]">
                {player.bio}
              </p>
            </section>

            <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
              <div className="border-b border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
                Attributes
              </div>
              <dl className="divide-y divide-[var(--color-divider)] px-3.5 text-xs">
                {[
                  ["Full Name", player.name],
                  ["Born", player.born],
                  ["Birthplace", player.birthPlace],
                  ["Height", player.height],
                  ["Jersey Number", `#${player.jerseyNumber}`],
                  ["Role", player.role.replace("_", " ")],
                  ["Batting Style", player.battingStyle],
                  ["Bowling Style", player.bowlingStyle],
                ].map(([label, val]) => (
                  <div key={label} className="flex justify-between py-2.5">
                    <dt className="text-[var(--color-text-secondary)]">{label}</dt>
                    <dd className="font-bold capitalize text-[var(--color-text-primary)]">
                      {val}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        )}
      </main>

      <BottomNav activeKey="more" />
    </div>
  );
}
