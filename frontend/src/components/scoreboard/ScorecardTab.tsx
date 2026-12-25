"use client";

import React, { useMemo, useState } from "react";
import {
  formatRunRate,
  type ComputedScoreboard,
} from "@/lib/utils/scoreboard";
import {
  DEMO_YET_TO_BAT,
  MOCK_OPPONENT_INNINGS,
  type CatalogMatch,
  type TeamInningsCard,
} from "@/lib/mock/catalogData";
import { EmptyState, LoadingSkeleton } from "@/components/ui";

export interface ScorecardTabProps {
  match: CatalogMatch;
  scoreboard: ComputedScoreboard;
  loading: boolean;
}

export function ScorecardTab({
  match,
  scoreboard,
  loading,
}: ScorecardTabProps) {
  const [selectedTeam, setSelectedTeam] = useState<"teamA" | "teamB">("teamA");

  const activeCard: TeamInningsCard = useMemo(() => {
    if (selectedTeam === "teamB") {
      return {
        ...MOCK_OPPONENT_INNINGS,
        teamName: match.teamB.name,
        shortName: match.teamB.shortName,
        score: match.teamB.score ?? MOCK_OPPONENT_INNINGS.score,
        overs: match.teamB.overs ?? MOCK_OPPONENT_INNINGS.overs,
      };
    }

    const battedNames = new Set(scoreboard.battingCard.map((b) => b.name));
    const yetToBat = DEMO_YET_TO_BAT.filter((name) => !battedNames.has(name));

    return {
      teamName: match.teamA.name,
      shortName: match.teamA.shortName,
      score: `${scoreboard.runs}/${scoreboard.wickets}`,
      overs: scoreboard.overs,
      runRate: formatRunRate(scoreboard.runRate),
      batting: scoreboard.battingCard,
      yetToBat,
      extras: scoreboard.extras,
      fallOfWickets: scoreboard.fallOfWickets,
      bowling: scoreboard.bowlingCard,
    };
  }, [selectedTeam, match, scoreboard]);

  if (loading) {
    return (
      <div className="space-y-4 p-3 sm:p-4">
        <div className="grid grid-cols-2 gap-2 rounded-[var(--radius-lg)] bg-[var(--color-mint-band)] p-1.5">
          <div className="h-8 animate-pulse rounded-[var(--radius-md)] bg-[#CDE8D8]" />
          <div className="h-8 animate-pulse rounded-[var(--radius-md)] bg-white/70" />
        </div>
        <LoadingSkeleton variant="table" count={2} />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-3 sm:p-4">
      {/* Team Toggle Pills */}
      <div
        role="group"
        aria-label="Select team scorecard"
        className="flex gap-2 rounded-[var(--radius-lg)] bg-[var(--color-mint-band)] p-1.5"
      >
        {(["teamA", "teamB"] as const).map((key) => {
          const team = key === "teamA" ? match.teamA : match.teamB;
          const isSelected = selectedTeam === key;
          const scoreLabel =
            key === "teamA"
              ? `${scoreboard.runs}/${scoreboard.wickets}`
              : (match.teamB.score ?? MOCK_OPPONENT_INNINGS.score);

          return (
            <button
              key={key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedTeam(key)}
              className={`tabular-nums flex flex-1 items-center justify-center gap-2 rounded-[var(--radius-md)] px-3 py-2 text-xs font-bold transition-colors ${
                isSelected
                  ? "bg-[var(--color-emerald-dark)] text-white shadow-xs"
                  : "bg-transparent text-[var(--color-text-primary)] hover:bg-white/70"
              }`}
            >
              <span>{team.shortName}</span>
              <span className="opacity-90">{scoreLabel}</span>
            </button>
          );
        })}
      </div>

      {activeCard.batting.length === 0 ? (
        <EmptyState
          title="No Scorecard Entries Yet"
          description={`Waiting for the first delivery of ${activeCard.teamName}'s innings.`}
        />
      ) : (
        <>
          {/* Batting Table */}
          <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
            <div className="flex items-center justify-between border-b border-[var(--color-divider)] bg-[var(--color-navy-header)] px-3.5 py-2.5 text-white">
              <h2 className="text-xs font-bold uppercase tracking-wide">
                {activeCard.teamName} Innings
              </h2>
              <span className="tabular-nums text-xs font-bold">
                {activeCard.score} ({activeCard.overs} ov)
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-[320px] w-full text-left text-xs">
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
                  {activeCard.batting.map((row) => (
                    <tr key={row.name}>
                      <td className="px-3.5 py-2.5">
                        <p className="font-bold text-[var(--color-text-primary)]">
                          {row.name}
                          {!row.isOut && (
                            <span className="ml-1 text-[var(--color-emerald-text)]">
                              *
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--color-text-secondary)]">
                          {row.dismissalText}
                        </p>
                      </td>
                      <td className="px-2 py-2.5 text-right font-extrabold text-[var(--color-text-primary)]">
                        {row.runs}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                        {row.ballsFaced}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                        {row.fours}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                        {row.sixes}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-[var(--color-text-primary)]">
                        {row.strikeRate.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Extras & Total Rows */}
            <div className="tabular-nums divide-y divide-[var(--color-divider)] border-t border-[var(--color-divider)] bg-[var(--color-surface-subtle)] px-3.5 text-xs">
              <div className="flex items-center justify-between py-2">
                <span className="font-semibold text-[var(--color-text-secondary)]">
                  Extras
                </span>
                <span className="text-[var(--color-text-primary)]">
                  <strong>{activeCard.extras.total}</strong> (wd{" "}
                  {activeCard.extras.wides}, nb {activeCard.extras.noBalls}, b{" "}
                  {activeCard.extras.byes}, lb {activeCard.extras.legByes}
                  {activeCard.extras.penalties > 0
                    ? `, p ${activeCard.extras.penalties}`
                    : ""}
                  )
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5 font-extrabold text-[var(--color-text-primary)]">
                <span>Total</span>
                <span>
                  {activeCard.score} ({activeCard.overs} ov, RR{" "}
                  {activeCard.runRate})
                </span>
              </div>
            </div>
          </section>

          {/* Yet to Bat */}
          {activeCard.yetToBat.length > 0 && (
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                Yet to Bat
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-primary)]">
                {activeCard.yetToBat.join(", ")}
              </p>
            </section>
          )}

          {/* Fall of Wickets */}
          {activeCard.fallOfWickets.length > 0 && (
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
              <h3 className="mb-2 text-[11px] font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                Fall of Wickets
              </h3>
              <div className="tabular-nums flex flex-wrap gap-2">
                {activeCard.fallOfWickets.map((fow) => (
                  <span
                    key={`${fow.wicketNumber}-${fow.batter}`}
                    className="rounded-full border border-[var(--color-divider)] bg-[var(--color-surface-subtle)] px-2.5 py-1 text-[11px] text-[var(--color-text-primary)]"
                  >
                    <strong>
                      {fow.wicketNumber}-{fow.score}
                    </strong>{" "}
                    ({fow.batter}, {fow.overs})
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Bowling Table */}
          <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
            <div className="border-b border-[var(--color-divider)] bg-[var(--color-mint-band)] px-3.5 py-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
                Bowling
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-[320px] w-full text-left text-xs">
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
                  {activeCard.bowling.map((bw) => (
                    <tr key={bw.name}>
                      <td className="px-3.5 py-2.5 font-bold text-[var(--color-text-primary)]">
                        {bw.name}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                        {bw.overs}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                        {bw.maidens}
                      </td>
                      <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                        {bw.runsConceded}
                      </td>
                      <td className="px-2 py-2.5 text-right font-extrabold text-[var(--color-text-primary)]">
                        {bw.wickets}
                      </td>
                      <td className="px-3.5 py-2.5 text-right text-[var(--color-text-primary)]">
                        {bw.economy.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
