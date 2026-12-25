import { LoadingSkeleton } from "@/components/ui";

export default function PlayerProfileLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <div className="h-[var(--header-height)] bg-[var(--color-navy-header)]" />
      <div className="flex items-center gap-3.5 bg-[var(--color-navy-header)] px-4 pb-4 pt-1">
        <div className="h-20 w-20 shrink-0 animate-pulse rounded-full bg-[var(--color-navy-surface)]" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-24 animate-pulse rounded-full bg-white/15" />
          <div className="h-5 w-40 animate-pulse rounded bg-white/20" />
          <div className="h-3 w-32 animate-pulse rounded bg-white/15" />
        </div>
      </div>
      <main className="space-y-4 p-3 sm:p-4">
        <LoadingSkeleton variant="podium" count={1} />
        <LoadingSkeleton variant="card" count={2} />
      </main>
    </div>
  );
}
