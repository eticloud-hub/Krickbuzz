import React from "react";

export type SkeletonVariant =
  | "text"
  | "row"
  | "card"
  | "circle"
  | "matchCard"
  | "table"
  | "podium"
  | "teamGrid"
  | "ballFeed";

export interface LoadingSkeletonProps {
  variant?: SkeletonVariant;
  count?: number;
  className?: string;
}

const SHIMMER_BLOCK = "animate-pulse rounded bg-[#E5E9EF]";
const SHIMMER_MINT = "animate-pulse rounded bg-[var(--color-mint-band)]";

function renderItem(
  variant: SkeletonVariant,
  index: number,
  className: string
) {
  switch (variant) {
    case "circle":
      return (
        <div
          key={index}
          className={`animate-pulse h-10 w-10 shrink-0 rounded-full bg-[#E5E9EF] ${className}`}
        />
      );

    case "matchCard":
      return (
        <div
          key={index}
          className={`rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5 ${className}`}
        >
          <div className="flex items-start justify-between gap-2 border-b border-[var(--color-divider)] pb-2.5">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className={`${SHIMMER_BLOCK} h-3 w-2/3`} />
              <div className={`${SHIMMER_BLOCK} h-2.5 w-1/2`} />
            </div>
            <div className={`${SHIMMER_MINT} h-5 w-14 rounded-full`} />
          </div>
          <div className="mt-3 space-y-2.5">
            {[0, 1].map((teamIdx) => (
              <div key={teamIdx} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="h-7 w-7 animate-pulse rounded-full bg-[#E5E9EF]" />
                  <div className={`${SHIMMER_BLOCK} h-3.5 w-24`} />
                </div>
                <div className={`${SHIMMER_BLOCK} h-4 w-16`} />
              </div>
            ))}
          </div>
          <div className="mt-3 border-t border-[var(--color-divider)] pt-2.5">
            <div className={`${SHIMMER_MINT} h-3 w-3/5`} />
          </div>
        </div>
      );

    case "table":
      return (
        <div
          key={index}
          className={`overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] ${className}`}
        >
          <div className="flex items-center justify-between border-b border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3.5 py-2.5">
            <div className="h-3 w-24 animate-pulse rounded bg-[#CDE8D8]" />
            <div className="h-3 w-12 animate-pulse rounded bg-[#CDE8D8]" />
          </div>
          <div className="divide-y divide-[var(--color-divider)]">
            {[0, 1, 2, 3].map((rowIdx) => (
              <div
                key={rowIdx}
                className="flex items-center justify-between gap-3 bg-[var(--color-surface-subtle)]/40 px-3.5 py-2.5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className={`${SHIMMER_BLOCK} h-3.5 w-28`} />
                  <div className={`${SHIMMER_BLOCK} h-2.5 w-20`} />
                </div>
                <div className="flex shrink-0 gap-3">
                  <div className={`${SHIMMER_BLOCK} h-3.5 w-6`} />
                  <div className={`${SHIMMER_BLOCK} h-3.5 w-6`} />
                  <div className={`${SHIMMER_BLOCK} h-3.5 w-8`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case "podium":
      return (
        <div
          key={index}
          className={`rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5 ${className}`}
        >
          <div className="mb-3 flex items-center justify-between">
            <div className={`${SHIMMER_BLOCK} h-3 w-24`} />
            <div className={`${SHIMMER_MINT} h-3 w-16`} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((pos) => (
              <div
                key={pos}
                className={`flex flex-col items-center gap-2 rounded-[var(--radius-md)] border p-3 ${
                  pos === 0
                    ? "border-[var(--color-mint-border)] bg-[var(--color-mint-band)]"
                    : "border-[var(--color-divider)] bg-[var(--color-surface-subtle)]"
                }`}
              >
                <div className={`${SHIMMER_BLOCK} h-4 w-8 rounded-full`} />
                <div className="h-10 w-10 animate-pulse rounded-full bg-[#DCE3EA]" />
                <div className={`${SHIMMER_BLOCK} h-3 w-14`} />
                <div className={`${SHIMMER_BLOCK} h-2.5 w-10`} />
              </div>
            ))}
          </div>
        </div>
      );

    case "teamGrid":
      return (
        <div key={index} className={`grid grid-cols-3 gap-2.5 sm:gap-3 ${className}`}>
          {Array.from({ length: 9 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col items-center justify-center gap-2 rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5"
            >
              <div className="h-14 w-14 animate-pulse rounded-full bg-[var(--color-mint-band)]" />
              <div className={`${SHIMMER_BLOCK} h-3 w-16`} />
              <div className={`${SHIMMER_BLOCK} h-2.5 w-10`} />
            </div>
          ))}
        </div>
      );

    case "ballFeed":
      return (
        <div
          key={index}
          className={`overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] ${className}`}
        >
          <div className="flex items-center justify-between border-b border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3.5 py-2">
            <div className="h-3 w-36 animate-pulse rounded bg-[#CDE8D8]" />
            <div className="h-3 w-12 animate-pulse rounded bg-[#CDE8D8]" />
          </div>
          <div className="divide-y divide-[var(--color-divider)]">
            {[0, 1, 2].map((ballIdx) => (
              <div key={ballIdx} className="flex items-start gap-3 px-3.5 py-3">
                <div className="flex shrink-0 flex-col items-center gap-1">
                  <div className={`${SHIMMER_BLOCK} h-2.5 w-6`} />
                  <div className="h-8 w-8 animate-pulse rounded-full bg-[#E5E9EF]" />
                </div>
                <div className="min-w-0 flex-1 space-y-2 pt-0.5">
                  <div className={`${SHIMMER_BLOCK} h-3 w-1/3`} />
                  <div className={`${SHIMMER_BLOCK} h-3 w-11/12`} />
                  <div className={`${SHIMMER_BLOCK} h-3 w-2/3`} />
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case "card":
      return (
        <div
          key={index}
          className={`rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5 ${className}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className={`${SHIMMER_MINT} h-4 w-16 rounded-full`} />
            <div className={`${SHIMMER_BLOCK} h-3 w-14`} />
          </div>
          <div className="mt-3 space-y-2">
            <div className={`${SHIMMER_BLOCK} h-4 w-3/4`} />
            <div className={`${SHIMMER_BLOCK} h-3 w-1/2`} />
          </div>
        </div>
      );

    case "row":
      return (
        <div
          key={index}
          className={`flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3 ${className}`}
        >
          <div className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-[var(--color-mint-band)]" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className={`${SHIMMER_BLOCK} h-3.5 w-3/4`} />
            <div className={`${SHIMMER_BLOCK} h-3 w-1/2`} />
          </div>
        </div>
      );

    case "text":
    default:
      return (
        <div
          key={index}
          className={`${SHIMMER_BLOCK} h-4 w-full ${className}`}
        />
      );
  }
}

export function LoadingSkeleton({
  variant = "text",
  count = 1,
  className = "",
}: LoadingSkeletonProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="space-y-3"
    >
      <span className="sr-only">Loading content...</span>
      {Array.from({ length: Math.max(1, count) }).map((_, idx) =>
        renderItem(variant, idx, className)
      )}
    </div>
  );
}
