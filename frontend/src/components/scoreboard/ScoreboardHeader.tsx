"use client";

import React from "react";
import { Play, Radio, Sparkles, WifiOff } from "lucide-react";
import type { CatalogMatch } from "@/lib/mock/catalogData";
import type { ScoreboardSnapshot } from "@/types/contract";
import { formatRunRate } from "@/lib/utils/scoreboard";
import type { WsConnectionStatus } from "@/lib/ws/socketClient";

export interface ScoreboardHeaderProps {
  match: CatalogMatch;
  scoreboard: ScoreboardSnapshot;
  connectionStatus: WsConnectionStatus;
  isAdmin: boolean;
  simulating: boolean;
  generatingSummary?: boolean;
  onSimulateBall?: () => void;
  onGenerateSummary?: () => void;
}

function getStatusPill(status: WsConnectionStatus) {
  if (status === "connected") {
    return {
      label: "LIVE",
      className: "bg-[var(--color-live-red)] text-white",
      dot: true,
    };
  }
  if (status === "connecting" || status === "reconnecting") {
    return {
      label: "RECONNECTING",
      className: "bg-[#D9A441] text-[#0F141E]",
      dot: false,
    };
  }
  return {
    label: "OFFLINE",
    className: "bg-white/15 text-[var(--color-text-on-navy-muted)]",
    dot: false,
  };
}

export function ScoreboardHeader({
  match,
  scoreboard,
  connectionStatus,
  isAdmin,
  simulating,
  generatingSummary = false,
  onSimulateBall,
  onGenerateSummary,
}: ScoreboardHeaderProps) {
  const pill = getStatusPill(connectionStatus);
  const safeRuns = Number.isFinite(scoreboard.runs) ? scoreboard.runs : 0;
  const safeWickets = Number.isFinite(scoreboard.wickets) ? scoreboard.wickets : 0;
  const safeLegalBalls = Number.isFinite(scoreboard.legalBalls)
    ? scoreboard.legalBalls
    : 0;
  const target =
    typeof match.target === "number" && Number.isFinite(match.target)
      ? match.target
      : undefined;
  const remainingRuns =
    target !== undefined ? Math.max(0, target - safeRuns) : null;
  const remainingBalls = Math.max(0, 120 - safeLegalBalls);

  const chaseText =
    match.status === "completed"
      ? match.statusText ?? "MATCH COMPLETED"
      : target !== undefined
        ? remainingRuns === 0
          ? `${match.teamA.name.toUpperCase()} WON!`
          : `${match.teamA.name.toUpperCase()} NEED ${remainingRuns} RUN${remainingRuns === 1 ? "" : "S"} IN ${remainingBalls} BALL${remainingBalls === 1 ? "" : "S"}`
        : match.statusText ?? "LIVE INNINGS IN PROGRESS";

  return (
    <section className="on-dark min-h-[168px] bg-[var(--color-navy-header)] px-3 pb-3 pt-2 text-white sm:px-4">
      {/* Status row (fixed min-height prevents jumps when buttons or pill state change) */}
      <div className="mb-3 flex min-h-[28px] flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`inline-flex min-w-[96px] shrink-0 items-center justify-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${pill.className}`}
          >
            {pill.dot ? (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 animate-pulse rounded-full bg-white"
              />
            ) : connectionStatus === "connected" ? (
              <Radio className="h-3 w-3" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3 w-3" aria-hidden="true" />
            )}
            <span>{pill.label}</span>
          </span>
          <span className="truncate text-[11px] font-medium text-[var(--color-text-on-navy-muted)]">
            {match.seriesName ?? match.venue}
          </span>
        </div>

        {isAdmin && (onSimulateBall || onGenerateSummary) && (
          <div className="flex flex-wrap items-center gap-1.5">
            {onGenerateSummary && (
              <button
                type="button"
                onClick={onGenerateSummary}
                disabled={generatingSummary}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--color-emerald)]/60 bg-[var(--color-navy-surface)] px-3 py-1 text-[11px] font-bold text-[var(--color-emerald)] transition-colors hover:bg-[var(--color-emerald)]/15 disabled:opacity-60"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>
                  {generatingSummary ? "Generating..." : "Generate AI Summary"}
                </span>
              </button>
            )}
            {onSimulateBall && (
              <button
                type="button"
                onClick={onSimulateBall}
                disabled={simulating}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--color-emerald)] px-3 py-1 text-[11px] font-bold text-[var(--color-navy-header)] transition-opacity hover:opacity-95 disabled:opacity-60"
              >
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                <span>{simulating ? "Simulating..." : "Simulate Ball"}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Dual-team scoreboard (fixed min-height prevents live update shift) */}
      <div className="grid min-h-[88px] grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-[var(--radius-lg)] bg-[var(--color-navy-surface)] px-3 py-3 sm:gap-4 sm:px-4">
        {/* Team A (live batting side) */}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2563EB] text-[10px] font-extrabold text-white"
            >
              {match.teamA.shortName.slice(0, 3)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold uppercase tracking-wide text-[var(--color-text-on-navy-muted)]">
                {match.teamA.shortName}
              </p>
              <p className="tabular-nums flex items-baseline text-lg font-extrabold leading-tight sm:text-2xl">
                <span aria-live="polite" aria-atomic="true">
                  {safeRuns}
                </span>
                <span aria-hidden="true">/</span>
                <span aria-live="assertive" aria-atomic="true">
                  {safeWickets}
                </span>
                <span className="sr-only">
                  runs for {safeWickets} wickets
                </span>
              </p>
            </div>
          </div>
          <p className="tabular-nums mt-1 text-[11px] font-medium text-[var(--color-text-on-navy-muted)]">
            Overs: <span className="text-white">{scoreboard.overs}</span> • CRR{" "}
            <span className="text-white">
              {formatRunRate(scoreboard.runRate)}
            </span>
          </p>
        </div>

        {/* Center VS */}
        <div className="flex flex-col items-center">
          <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[10px] font-bold tracking-widest text-[var(--color-text-on-navy-muted)]">
            VS
          </span>
        </div>

        {/* Team B */}
        <div className="min-w-0 text-right">
          <div className="flex items-center justify-end gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold uppercase tracking-wide text-[var(--color-text-on-navy-muted)]">
                {match.teamB.shortName}
              </p>
              <p className="tabular-nums text-lg font-extrabold leading-tight text-white/95 sm:text-2xl">
                {match.teamB.score ?? "Yet to bat"}
              </p>
            </div>
            <span
              aria-hidden="true"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D9A441] text-[10px] font-extrabold text-[#0F141E]"
            >
              {match.teamB.shortName.slice(0, 3)}
            </span>
          </div>
          <p className="tabular-nums mt-1 text-[11px] font-medium text-[var(--color-text-on-navy-muted)]">
            {match.teamB.overs ? `Overs: ${match.teamB.overs}` : "Innings 1"}
          </p>
        </div>
      </div>

      {/* Required / Result line in teal */}
      <p className="tabular-nums mt-2.5 min-h-[16px] truncate text-center text-xs font-bold uppercase tracking-wide text-[var(--color-info-teal)]">
        {chaseText}
      </p>
    </section>
  );
}
