"use client";

import React from "react";
import { ArrowRight, Radio, Sparkles } from "lucide-react";
import type { Ball, InningsSummary } from "@/types/contract";
import type { ComputedScoreboard } from "@/lib/utils/scoreboard";
import {
  BallBadge,
  EmptyState,
  LoadingSkeleton,
} from "@/components/ui";
import {
  formatBallBadgeLabel,
  formatOverBall,
} from "@/lib/utils/ballFormat";

export interface LiveMatchTabProps {
  balls: Ball[];
  scoreboard: ComputedScoreboard;
  inningsSummary: InningsSummary | null;
  loading: boolean;
  onOpenScorecard: () => void;
}

export function LiveMatchTab({
  balls,
  scoreboard,
  inningsSummary,
  loading,
  onOpenScorecard,
}: LiveMatchTabProps) {
  const notOutBatters = scoreboard.battingCard.filter((b) => !b.isOut);
  const activeBatters =
    notOutBatters.length > 0
      ? notOutBatters.slice(-2)
      : scoreboard.battingCard.slice(-2);

  const activeBowlers = scoreboard.bowlingCard.slice(-2).reverse();

  // Partnership since the last wicket fell
  const lastWicket =
    scoreboard.fallOfWickets[scoreboard.fallOfWickets.length - 1];
  const partnershipStartSeq = lastWicket ? lastWicket.seq : -1;
  let partnershipRuns = 0;
  let partnershipBalls = 0;
  for (const ball of balls) {
    if (ball.seq > partnershipStartSeq) {
      partnershipRuns += ball.runsBatter + ball.runsExtra;
      if (ball.extraType !== "wide" && ball.extraType !== "no_ball") {
        partnershipBalls += 1;
      }
    }
  }
  const partnership = { runs: partnershipRuns, balls: partnershipBalls };

  const recentCommentary = [...balls].reverse().slice(0, 6);

  if (loading) {
    return (
      <div className="space-y-4 p-3 sm:p-4">
        <div
          role="status"
          aria-live="polite"
          aria-busy="true"
          className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5"
        >
          <span className="sr-only">Loading last 10 balls...</span>
          <div className="mb-2.5 h-3 w-24 animate-pulse rounded bg-[#E5E9EF]" />
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-[var(--color-mint-band)]"
              />
            ))}
          </div>
        </div>
        <LoadingSkeleton variant="table" count={2} />
        <LoadingSkeleton variant="ballFeed" count={1} />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-3 sm:p-4">
      {/* Innings Summary banner when WS event arrives */}
      {inningsSummary && (
        <section
          aria-label={`Innings ${inningsSummary.innings} Summary`}
          className="rounded-[var(--radius-lg)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] p-3.5"
        >
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>AI Innings {inningsSummary.innings} Summary (3 Highlights)</span>
          </div>
          <ul className="mt-2 space-y-1.5 text-xs text-[var(--color-text-primary)]">
            {inningsSummary.highlights.slice(0, 3).map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-emerald-dark)]"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Last 10 Balls Strip */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
            Last 10 Balls
          </h2>
          <span className="tabular-nums text-[11px] font-semibold text-[var(--color-text-secondary)]">
            P&apos;ship:{" "}
            <strong className="text-[var(--color-text-primary)]">
              {partnership.runs} ({partnership.balls})
            </strong>
          </span>
        </div>

        <div className="min-h-[34px]">
          {scoreboard.lastTenBalls.length === 0 ? (
            <p className="py-1 text-xs text-[var(--color-text-secondary)]">
              Waiting for the first delivery...
            </p>
          ) : (
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
              {scoreboard.lastTenBalls.map((ball) => (
                <BallBadge
                  key={ball.seq}
                  label={formatBallBadgeLabel(ball)}
                  runsBatter={ball.runsBatter}
                  extraType={ball.extraType}
                  isWicket={ball.isWicket}
                  size="md"
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {balls.length === 0 ? (
        <EmptyState
          icon={<Radio className="h-5 w-5" aria-hidden="true" />}
          title="Live Action Starting Soon"
          description="As deliveries arrive over the live stream, batters, bowlers, and ball-by-ball commentary will update automatically."
        />
      ) : (
        <>
          {/* Current Batters Table */}
          <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
            <div className="flex items-center justify-between border-b border-[var(--color-divider)] bg-[var(--color-mint-band)] px-3.5 py-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
                Batters
              </h2>
              <button
                type="button"
                onClick={onOpenScorecard}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--color-emerald-text)] hover:underline"
              >
                <span>Full Scorecard</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--color-divider)] bg-[var(--color-surface-subtle)] text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-3.5 py-2">Batter</th>
                    <th className="px-2 py-2 text-right">R</th>
                    <th className="px-2 py-2 text-right">B</th>
                    <th className="px-2 py-2 text-right">4s</th>
                    <th className="px-2 py-2 text-right">6s</th>
                    <th className="px-3.5 py-2 text-right">SR</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums divide-y divide-[var(--color-divider)]">
                  {activeBatters.map((batter, idx) => (
                    <tr key={batter.name}>
                      <td className="px-3.5 py-2.5 font-bold text-[var(--color-text-primary)]">
                        {batter.name}
                        {idx === 0 && !batter.isOut && (
                          <span className="ml-1 text-[var(--color-emerald-text)]">
                            *
                          </span>
                        )}
                      </td>
                      <td className="px-2 py-2.5 text-right font-extrabold text-[var(--color-text-primary)]">
                        {batter.runs}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                        {batter.ballsFaced}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                        {batter.fours}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                        {batter.sixes}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-medium text-[var(--color-text-primary)]">
                        {batter.strikeRate.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Active Bowlers Table */}
          <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
            <div className="border-b border-[var(--color-divider)] bg-[var(--color-mint-band)] px-3.5 py-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
                Bowlers
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--color-divider)] bg-[var(--color-surface-subtle)] text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-3.5 py-2">Bowler</th>
                    <th className="px-2 py-2 text-right">O</th>
                    <th className="px-2 py-2 text-right">M</th>
                    <th className="px-2 py-2 text-right">R</th>
                    <th className="px-2 py-2 text-right">W</th>
                    <th className="px-3.5 py-2 text-right">ECO</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums divide-y divide-[var(--color-divider)]">
                  {activeBowlers.map((bowler) => (
                    <tr key={bowler.name}>
                      <td className="px-3.5 py-2.5 font-bold text-[var(--color-text-primary)]">
                        {bowler.name}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                        {bowler.overs}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                        {bowler.maidens}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                        {bowler.runsConceded}
                      </td>
                      <td className="px-2 py-2.5 text-right font-extrabold text-[var(--color-text-primary)]">
                        {bowler.wickets}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-medium text-[var(--color-text-primary)]">
                        {bowler.economy.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Recent Commentary Stream */}
          <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                Recent Commentary
              </h2>
              <span className="rounded-full bg-[var(--color-mint-band)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-emerald-text)]">
                AI Commentary • Gemini / fallback
              </span>
            </div>
            <ul className="divide-y divide-[var(--color-divider)]">
              {recentCommentary.map((ball) => (
                <li key={ball.seq} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="flex shrink-0 flex-col items-center gap-1">
                    <span className="tabular-nums text-[10px] font-bold text-[var(--color-text-secondary)]">
                      {formatOverBall(ball)}
                    </span>
                    <BallBadge
                      label={formatBallBadgeLabel(ball)}
                      runsBatter={ball.runsBatter}
                      extraType={ball.extraType}
                      isWicket={ball.isWicket}
                      size="sm"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[var(--color-text-primary)]">
                      {ball.bowler} to {ball.batter}
                    </p>
                    <div className="mt-0.5 min-h-[2.5rem]">
                      {ball.commentary ? (
                        <div className="flex items-start gap-1.5">
                          <span
                            title="AI-generated commentary"
                            className="mt-0.5 inline-flex shrink-0 items-center rounded bg-[var(--color-mint-band)] px-1 py-0.5 text-[9px] font-extrabold uppercase leading-none text-[var(--color-emerald-text)]"
                          >
                            AI
                          </span>
                          <p className="text-xs leading-relaxed text-[var(--color-text-secondary)]">
                            {ball.commentary}
                          </p>
                        </div>
                      ) : (
                        <div
                          aria-label="Loading commentary"
                          className="space-y-1.5 pt-1"
                        >
                          <div className="h-3 w-11/12 animate-pulse rounded bg-[#E5E9EF]" />
                          <div className="h-3 w-2/3 animate-pulse rounded bg-[#E5E9EF]" />
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
