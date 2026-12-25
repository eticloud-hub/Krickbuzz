import { LoadingSkeleton } from "@/components/ui";

export default function SeriesDetailLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <div className="h-[var(--header-height)] bg-[var(--color-navy-header)]" />
      <div className="flex h-11 items-center gap-4 bg-[var(--color-navy-header)] px-4">
        {Array.from({ length: 5 }).map((_, idx) => (
          <div key={idx} className="h-3 w-12 animate-pulse rounded bg-white/20" />
        ))}
      </div>
      <main className="space-y-4 p-3 sm:p-4">
        <LoadingSkeleton variant="card" count={2} />
        <LoadingSkeleton variant="table" count={1} />
      </main>
    </div>
  );
}
