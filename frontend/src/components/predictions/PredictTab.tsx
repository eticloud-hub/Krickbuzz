"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Lock, Target, Trophy } from "lucide-react";
import type {
  LeaderboardEntry,
  PredictionBucket,
  PredictionResponse,
} from "@/types/contract";
import { ApiError, api } from "@/lib/api/client";
import { useAuth } from "@/lib/store/authStore";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "@/components/ui";

export interface PredictTabProps {
  matchId: string;
  currentInnings: number;
  legalBalls: number;
  predictions: PredictionResponse[];
  leaderboard: LeaderboardEntry[];
  scoredOver: number | null;
  loadingLeaderboard: boolean;
  onPredictionCreated: (prediction: PredictionResponse) => void;
}

interface OptimisticPrediction extends PredictionResponse {
  optimistic: true;
}

const BUCKET_OPTIONS: {
  value: PredictionBucket;
  label: string;
  hint: string;
}[] = [
  { value: "0-5", label: "0–5 Runs", hint: "Tight over" },
  { value: "6-10", label: "6–10 Runs", hint: "Balanced over" },
  { value: "11+", label: "11+ Runs", hint: "Big over" },
];

export function PredictTab({
  matchId,
  currentInnings,
  legalBalls,
  predictions,
  leaderboard,
  scoredOver,
  loadingLeaderboard,
  onPredictionCreated,
}: PredictTabProps) {
  const { token, isAuthenticated } = useAuth();
  const currentOverIndex = Math.floor(legalBalls / 6); // 0-indexed current over

  const selectableOvers = useMemo(
    () => [currentOverIndex, currentOverIndex + 1, currentOverIndex + 2],
    [currentOverIndex]
  );

  const [selectedOver, setSelectedOver] = useState<number>(currentOverIndex + 1);
  const [selectedBucket, setSelectedBucket] = useState<PredictionBucket>("6-10");
  const [optimisticPred, setOptimisticPred] =
    useState<OptimisticPrediction | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const submitting = optimisticPred !== null;
  const isSelectedOverLocked =
    selectedOver <= currentOverIndex && legalBalls % 6 > 0;

  const confirmedForOver = predictions.find(
    (p) => p.innings === currentInnings && p.over === selectedOver
  );
  const optimisticForOver =
    optimisticPred &&
    optimisticPred.innings === currentInnings &&
    optimisticPred.over === selectedOver
      ? optimisticPred
      : null;

  // Merged history list placing the optimistic item at the top while in flight
  const displayHistory = useMemo(() => {
    if (!optimisticPred) return predictions;
    const withoutMatch = predictions.filter(
      (p) =>
        !(
          p.innings === optimisticPred.innings &&
          p.over === optimisticPred.over
        )
    );
    return [optimisticPred, ...withoutMatch];
  }, [predictions, optimisticPred]);

  async function handleSubmit() {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!isAuthenticated || !token) {
      setErrorMsg("Please sign in to submit over predictions.");
      return;
    }

    if (isSelectedOverLocked) {
      setErrorMsg("This over has already started and predictions are locked.");
      return;
    }

    // Optimistic update: show selected bucket immediately as "Submitting..."
    const pendingEntry: OptimisticPrediction = {
      id: `optimistic-${currentInnings}-${selectedOver}`,
      matchId,
      innings: currentInnings,
      over: selectedOver,
      bucket: selectedBucket,
      status: "pending",
      createdAt: new Date().toISOString(),
      optimistic: true,
    };
    setOptimisticPred(pendingEntry);

    try {
      const response = await api.submitPrediction(
        matchId,
        {
          innings: currentInnings,
          over: selectedOver,
          bucket: selectedBucket,
        },
        token
      );

      setOptimisticPred(null);
      onPredictionCreated({
        ...response,
        matchId,
        innings: currentInnings,
        over: selectedOver,
        bucket: selectedBucket,
        status: response.status ?? "pending",
        createdAt: response.createdAt ?? new Date().toISOString(),
      });
      setSuccessMsg(
        `Locked in "${selectedBucket}" runs for Over ${selectedOver + 1}!`
      );
    } catch (err) {
      // Roll back optimistic entry cleanly
      setOptimisticPred(null);
      if (err instanceof ApiError && err.status === 409) {
        setErrorMsg(
          "You already submitted a prediction for this over or voting is locked (HTTP 409)."
        );
      } else if (err instanceof ApiError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg("Unable to submit prediction right now. Reverted.");
      }
    }
  }

  return (
    <div className="space-y-4 p-3 sm:p-4">
      {/* Prediction Card */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-[var(--color-text-primary)]">
              Predict Upcoming Over
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Pick the total runs scored in the over before the first ball is bowled.
            </p>
          </div>
          {isSelectedOverLocked && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-live-red-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-live-red)]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Over Locked</span>
            </span>
          )}
        </div>

        {/* Over Selector */}
        <div
          role="group"
          aria-label="Select upcoming over"
          className="mt-3 flex gap-2 overflow-x-auto pb-1"
        >
          {selectableOvers.map((overIdx) => {
            const locked = overIdx <= currentOverIndex && legalBalls % 6 > 0;
            const active = selectedOver === overIdx;
            return (
              <button
                key={overIdx}
                type="button"
                aria-pressed={active}
                disabled={submitting}
                onClick={() => {
                  setSelectedOver(overIdx);
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`tabular-nums inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors disabled:opacity-60 ${
                  active
                    ? "border-[var(--color-navy-header)] bg-[var(--color-navy-header)] text-white"
                    : "border-[var(--color-divider-strong)] bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] hover:border-[var(--color-emerald)]"
                }`}
              >
                {locked && <Lock className="h-3 w-3 opacity-80" aria-hidden="true" />}
                <span>Over {overIdx + 1}</span>
              </button>
            );
          })}
        </div>

        {/* Three Bucket Cards */}
        <div
          role="radiogroup"
          aria-label="Select runs bucket"
          className="mt-3 grid grid-cols-3 gap-2"
        >
          {BUCKET_OPTIONS.map((option) => {
            const isSelected = selectedBucket === option.value;
            const isSubmittingThis =
              optimisticForOver?.bucket === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                disabled={
                  isSelectedOverLocked ||
                  Boolean(confirmedForOver) ||
                  submitting
                }
                onClick={() => setSelectedBucket(option.value)}
                className={`rounded-[var(--radius-md)] border px-2 py-3 text-center transition-all disabled:cursor-not-allowed disabled:opacity-70 ${
                  isSelected
                    ? "border-[var(--color-emerald-dark)] bg-[var(--color-mint-band)] text-[var(--color-emerald-text)] shadow-xs"
                    : "border-[var(--color-divider)] bg-[var(--color-surface-subtle)] text-[var(--color-text-primary)] hover:border-[var(--color-emerald)]"
                }`}
              >
                <p className="tabular-nums text-sm font-extrabold">
                  {option.label}
                </p>
                <p className="mt-0.5 text-[10px] font-semibold text-[var(--color-text-secondary)]">
                  {isSubmittingThis ? "Submitting..." : option.hint}
                </p>
              </button>
            );
          })}
        </div>

        {errorMsg && (
          <div className="mt-3">
            <ErrorBanner tone="warning" message={errorMsg} />
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="mt-3 flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3 py-2 text-xs font-semibold text-[var(--color-emerald-text)]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          {!isAuthenticated ? (
            <Link
              href="/login"
              className="rounded-full bg-[var(--color-emerald-dark)] px-4 py-2 text-xs font-bold text-white"
            >
              Sign in to Predict
            </Link>
          ) : confirmedForOver ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-emerald-text)]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>
                Confirmed: {confirmedForOver.bucket} runs for Over{" "}
                {confirmedForOver.over + 1}
              </span>
            </span>
          ) : optimisticForOver ? (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-text-secondary)]"
            >
              <Clock className="h-4 w-4 animate-pulse" aria-hidden="true" />
              <span>
                Submitting {optimisticForOver.bucket} for Over{" "}
                {optimisticForOver.over + 1}...
              </span>
            </span>
          ) : (
            <button
              type="button"
              disabled={submitting || isSelectedOverLocked}
              onClick={() => void handleSubmit()}
              className="rounded-full bg-[var(--color-emerald-dark)] px-5 py-2 text-xs font-bold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Lock Prediction ({selectedBucket})
            </button>
          )}
        </div>
      </section>

      {/* Prediction History */}
      <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
        <h3 className="mb-2.5 text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
          Your Prediction History
        </h3>
        {displayHistory.length === 0 ? (
          <EmptyState
            compact
            icon={<Target className="h-4 w-4" aria-hidden="true" />}
            title="No Predictions Yet"
            description="Lock a run bucket above for an upcoming over to track your picks here."
          />
        ) : (
          <ul className="divide-y divide-[var(--color-divider)] text-xs">
            {displayHistory.map((pred) => {
              const isOptimistic =
                "optimistic" in pred && Boolean(pred.optimistic);
              return (
                <li
                  key={`${pred.innings}-${pred.over}`}
                  className={`flex items-center justify-between py-2 first:pt-0 last:pb-0 ${
                    isOptimistic ? "opacity-75" : ""
                  }`}
                >
                  <span className="tabular-nums font-bold text-[var(--color-text-primary)]">
                    Innings {pred.innings} • Over {pred.over + 1}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums rounded-full bg-[var(--color-mint-band)] px-2.5 py-0.5 font-bold text-[var(--color-emerald-text)]">
                      {pred.bucket}
                    </span>
                    <span
                      className={`text-[11px] font-semibold uppercase ${
                        isOptimistic
                          ? "animate-pulse text-[var(--color-info-teal-text)]"
                          : "text-[var(--color-text-secondary)]"
                      }`}
                    >
                      {isOptimistic ? "Submitting..." : (pred.status ?? "pending")}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Live Leaderboard */}
      <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]">
        <div className="flex items-center justify-between border-b border-[var(--color-divider)] bg-[var(--color-navy-header)] px-3.5 py-2.5 text-white">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 text-[var(--color-emerald)]" aria-hidden="true" />
            <h3 className="text-xs font-extrabold uppercase tracking-wide">
              Live Leaderboard
            </h3>
          </div>
          {scoredOver !== null && (
            <span className="tabular-nums text-[11px] text-[var(--color-text-on-navy-muted)]">
              After Over {scoredOver + 1}
            </span>
          )}
        </div>

        {loadingLeaderboard ? (
          <div className="p-3.5">
            <LoadingSkeleton variant="table" count={1} />
          </div>
        ) : leaderboard.length === 0 ? (
          <div className="p-3.5">
            <EmptyState
              compact
              icon={<Trophy className="h-4 w-4" aria-hidden="true" />}
              title="Leaderboard Waiting"
              description="Rankings update live after the first completed over is scored."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--color-divider)] bg-[var(--color-surface-subtle)] text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
                <tr>
                  <th className="px-3.5 py-2">Rank</th>
                  <th className="px-2 py-2">Player</th>
                  <th className="px-2 py-2 text-right">Exact Hits</th>
                  <th className="px-3.5 py-2 text-right">Points</th>
                </tr>
              </thead>
              <tbody className="tabular-nums divide-y divide-[var(--color-divider)]">
                {leaderboard.map((entry) => (
                  <tr key={entry.userId}>
                    <td className="px-3.5 py-2.5 font-extrabold text-[var(--color-text-primary)]">
                      #{entry.rank}
                    </td>
                    <td className="px-2 py-2.5 font-semibold text-[var(--color-text-primary)]">
                      {entry.name}
                    </td>
                    <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                      {entry.exactHits}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-extrabold text-[var(--color-emerald-text)]">
                      {entry.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
