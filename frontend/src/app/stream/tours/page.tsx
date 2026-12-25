import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AppHeader, BottomNav, LiveBadge } from "@/components/ui";
import { EntityAvatar } from "@/components/ui/EntityAvatar";
import { catalogApi } from "@/lib/api/catalog";

export default async function StreamingToursPage() {
  const tours = await catalogApi.getStreamingTours();

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <AppHeader
        title="Streaming Tours"
        subtitle="Active & upcoming broadcast tours"
        showBack
        showSearch={false}
        showNotifications={false}
      />

      <main className="flex-1 space-y-2.5 p-3 sm:p-4">
        {tours.map((tour) => (
          <Link
            key={tour.id}
            href={`/series/${tour.seriesId}`}
            className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5 transition-colors hover:border-[var(--color-emerald)]"
          >
            <EntityAvatar
              label={tour.shortName}
              color={tour.accentColor}
              size="lg"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-extrabold text-[var(--color-text-primary)]">
                {tour.name}
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                {tour.liveCount > 0
                  ? `${tour.liveCount} live stream active`
                  : "Upcoming broadcast schedule"}
              </p>
            </div>
            {tour.liveCount > 0 && <LiveBadge />}
            <ChevronRight
              className="h-4 w-4 shrink-0 text-[var(--color-text-secondary)]"
              aria-hidden="true"
            />
          </Link>
        ))}
      </main>

      <BottomNav activeKey="stream" />
    </div>
  );
}
