import { LoadingSkeleton } from "@/components/ui";

export default function RankingsLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <div className="h-[var(--header-height)] bg-[var(--color-navy-header)]" />
      <div className="flex h-11 items-center gap-4 bg-[var(--color-navy-header)] px-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="h-3 w-14 animate-pulse rounded bg-white/20" />
        ))}
      </div>
      <div className="flex h-12 items-center gap-2 border-b border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-4">
        <div className="h-7 w-14 animate-pulse rounded-full bg-[#CDE8D8]" />
        <div className="h-7 w-16 animate-pulse rounded-full bg-white/80" />
      </div>
      <main className="space-y-4 p-3 sm:p-4">
        <LoadingSkeleton variant="podium" count={1} />
        <LoadingSkeleton variant="table" count={1} />
      </main>
    </div>
  );
}
