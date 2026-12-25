import { LoadingSkeleton } from "@/components/ui";

export default function MatchesLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <div className="h-[var(--header-height)] bg-[var(--color-navy-header)]" />
      <div className="flex h-11 items-center gap-4 border-b border-[var(--color-divider)] bg-[var(--color-canvas)] px-4">
        <div className="h-3.5 w-12 animate-pulse rounded bg-[#E5E9EF]" />
        <div className="h-3.5 w-16 animate-pulse rounded bg-[#E5E9EF]" />
        <div className="h-3.5 w-14 animate-pulse rounded bg-[#E5E9EF]" />
      </div>
      <div className="flex h-12 items-center gap-2 border-b border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-4">
        <div className="h-7 w-12 animate-pulse rounded-full bg-[#CDE8D8]" />
        <div className="h-7 w-24 animate-pulse rounded-full bg-white/80" />
        <div className="h-7 w-16 animate-pulse rounded-full bg-white/80" />
      </div>
      <main className="p-3 sm:p-4">
        <LoadingSkeleton variant="matchCard" count={3} />
      </main>
    </div>
  );
}
