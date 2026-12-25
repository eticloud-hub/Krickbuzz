import { LoadingSkeleton } from "@/components/ui";

export default function SeriesLoading() {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <div className="h-[var(--header-height)] bg-[var(--color-navy-header)]" />
      <div className="flex h-12 items-center gap-2 border-b border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-4">
        <div className="h-7 w-12 animate-pulse rounded-full bg-[#CDE8D8]" />
        <div className="h-7 w-20 animate-pulse rounded-full bg-white/80" />
        <div className="h-7 w-20 animate-pulse rounded-full bg-white/80" />
      </div>
      <main className="p-3 sm:p-4">
        <LoadingSkeleton variant="card" count={4} />
      </main>
    </div>
  );
}
