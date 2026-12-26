"use client";

import React, { useMemo } from "react";
import { MessageSquareText } from "lucide-react";
import type { Ball } from "@/types/contract";
import { BallBadge, EmptyState, LoadingSkeleton } from "@/components/ui";
import {
  formatBallBadgeLabel,
  formatOverBall,
} from "@/lib/utils/ballFormat";
import { isLegalDelivery } from "@/lib/utils/scoreboard";

export interface CommentaryTabProps {
  balls: Ball[];
  loading: boolean;
}

interface OverGroup {
  key: string;
  innings: number;
  overNumber: number; // 1-indexed for display ("END OF OVER 1")
  runs: number;
  wickets: number;
  legalCount: number;
  balls: Ball[];
}

export function CommentaryTab({ balls, loading }: CommentaryTabProps) {
  const overGroups = useMemo<OverGroup[]>(() => {
    const map = new Map<string, OverGroup>();
    const descending = [...balls].sort((a, b) => b.seq - a.seq);

    for (const ball of descending) {
      const key = `${ball.innings}-${ball.over}`;
      let group = map.get(key);
      if (!group) {
        group = {
          key,
          innings: ball.innings,
          overNumber: ball.over + 1,
          runs: 0,
          wickets: 0,
          legalCount: 0,
          balls: [],
        };
        map.set(key, group);
      }
      group.balls.push(ball);
      group.runs += ball.runsBatter + ball.runsExtra;
      if (ball.isWicket) group.wickets += 1;
      if (isLegalDelivery(ball.extraType)) group.legalCount += 1;
    }

    return Array.from(map.values());
  }, [balls]);

  if (loading) {
    return (
      <div className="space-y-4 p-3 sm:p-4">
        <LoadingSkeleton variant="ballFeed" count={2} />
      </div>
    );
  }

  if (overGroups.length === 0) {
    return (
      <div className="p-3 sm:p-4">
        <EmptyState
          icon={<MessageSquareText className="h-5 w-5" aria-hidden="true" />}
          title="No Commentary Yet"
          description="Live ball-by-ball commentary will stream here as soon as play begins."
        />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-[var(--color-text-secondary)]">
          Ball-by-ball feed
        </p>
        <span className="rounded-full bg-[var(--color-mint-band)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--color-emerald-text)]">
          AI Commentary • Gemini / fallback
        </span>
      </div>
      {overGroups.map((group) => (
        <section
          key={group.key}
          className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]"
        >
          {/* Pale Mint Over Summary Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3.5 py-2">
            <span className="tabular-nums text-xs font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
              {group.legalCount >= 6
                ? `END OF OVER ${group.overNumber} — ${group.runs} RUN${group.runs === 1 ? "" : "S"}`
                : `OVER ${group.overNumber} IN PROGRESS — ${group.runs} RUN${group.runs === 1 ? "" : "S"}`}
            </span>
            <span className="tabular-nums text-[11px] font-bold text-[var(--color-text-primary)]">
              {group.wickets > 0 ? `${group.wickets} Wkt • ` : ""}
              {group.legalCount}/6 balls
            </span>
          </div>

          <ul className="divide-y divide-[var(--color-divider)]">
            {group.balls.map((ball) => (
              <li key={ball.seq} className="flex items-start gap-3 px-3.5 py-3">
                <div className="flex shrink-0 flex-col items-center gap-1">
                  <span className="tabular-nums text-[11px] font-bold text-[var(--color-text-secondary)]">
                    {formatOverBall(ball)}
                  </span>
                  <BallBadge
                    label={formatBallBadgeLabel(ball)}
                    runsBatter={ball.runsBatter}
                    extraType={ball.extraType}
                    isWicket={ball.isWicket}
                    size="md"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[var(--color-text-primary)]">
                    {ball.bowler} to {ball.batter}
                    {ball.isWicket && (
                      <span className="ml-2 rounded bg-[var(--color-live-red-bg)] px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-[var(--color-live-red)]">
                        WICKET
                      </span>
                    )}
                  </p>
                  <div className="mt-1 min-h-[2.75rem]">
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
                        role="status"
                        aria-label="Generating AI commentary"
                        className="space-y-1.5 pt-0.5"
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
      ))}
    </div>
  );
}
