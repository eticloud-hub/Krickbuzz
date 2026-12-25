import { LoadingSkeleton } from "@/components/ui";

export default function MatchDetailsLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-8">
      <div className="h-[var(--header-height)] bg-[var(--color-navy-header)]" />
      <div className="bg-[var(--color-navy-header)] px-4 pb-4 pt-2">
        <div className="h-24 animate-pulse rounded-[var(--radius-lg)] bg-[var(--color-navy-surface)]" />
        <div className="mx-auto mt-2.5 h-3 w-48 animate-pulse rounded bg-white/15" />
      </div>
      <div className="flex h-11 items-center gap-4 bg-[var(--color-navy-header)] px-4">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="h-3 w-12 animate-pulse rounded bg-white/20" />
        ))}
      </div>
      <main className="space-y-4 p-3 sm:p-4">
        <LoadingSkeleton variant="table" count={2} />
        <LoadingSkeleton variant="ballFeed" count={1} />
      </main>
    </div>
  );
}
