import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  Newspaper,
  Play,
  Sparkles,
  Trophy,
  TrendingUp,
  User,
  Users,
} from "lucide-react";
import { AppHeader, BottomNav, LiveBadge } from "@/components/ui";
import { EntityAvatar } from "@/components/ui/EntityAvatar";
import { CricketWordmark } from "@/components/layout/CricketWordmark";
import { HomeLiveCarousel } from "@/components/matches/HomeLiveCarousel";
import { HomeTopStrip } from "@/components/matches/HomeTopStrip";
import { DEMO_MATCH } from "@/lib/mock/catalogData";
import { catalogApi } from "@/lib/api/catalog";

export default async function HomePage() {
  const feed = await catalogApi.getHomeFeed();

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <AppHeader
        title={<CricketWordmark variant="light" size="sm" />}
        showSearch={false}
        showNotifications={false}
        rightSlot={
          <div className="flex items-center gap-1">
            <Link
              href="/search"
              className="rounded-full px-2.5 py-1 text-xs font-semibold text-white/90 transition-colors hover:bg-white/10 hover:text-white"
            >
              Search
            </Link>
            <Link
              href="/profile"
              aria-label="My Profile"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10"
            >
              <User className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        }
      />

      {/* Dynamic Horizontal Top Match Strip (from GET /api/matches) */}
      <HomeTopStrip />

      <main className="flex-1 space-y-5 py-4">
        {/* Live Matches Carousel (demo featured first) */}
        <section aria-label="Live matches" className="space-y-2.5">
          <div className="flex items-center justify-between px-3 sm:px-4">
            <div className="flex items-center gap-2">
              <LiveBadge label="LIVE" />
              <h1 className="text-sm font-extrabold text-[var(--color-text-primary)]">
                Live Matches
              </h1>
            </div>
            <Link
              href="/matches"
              className="inline-flex items-center gap-0.5 text-xs font-bold text-[var(--color-emerald-text)] hover:underline"
            >
              <span>See all</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <HomeLiveCarousel initialMatches={[DEMO_MATCH]} />

          {/* Prominent Ask AI entry card */}
          <div className="px-3 pt-1 sm:px-4">
            <Link
              href="/matches/demo?tab=ask"
              className="on-dark group flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--color-emerald)]/40 bg-[var(--color-navy-header)] px-4 py-3 text-white shadow-sm transition-colors hover:border-[var(--color-emerald)]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-emerald)] text-[var(--color-navy-header)]">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-extrabold text-white">
                    <span>Ask AI</span>
                    <span className="rounded-full bg-[var(--color-emerald)]/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[var(--color-emerald)]">
                      Live Match Q&amp;A
                    </span>
                  </p>
                  <p className="truncate text-xs text-[var(--color-text-on-navy-muted)]">
                    Ask grounded questions on scores, batters, bowlers &amp; run rate
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--color-emerald)] px-3 py-1.5 text-xs font-extrabold text-[var(--color-navy-header)] transition-transform group-hover:translate-x-0.5">
                <span>Ask AI</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </Link>
          </div>
        </section>

        {/* Quick Actions */}
        <section className="px-3 sm:px-4">
          <div className="grid grid-cols-4 gap-2">
            {[
              { href: "/matches", label: "Schedule", icon: Calendar },
              { href: "/series", label: "Series", icon: Trophy },
              { href: "/teams", label: "Teams", icon: Users },
              { href: "/rankings", label: "Rankings", icon: TrendingUp },
            ].map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-[var(--radius-lg)] border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-2 py-3 text-center transition-colors hover:border-[var(--color-emerald)]"
                >
                  <Icon
                    className="h-5 w-5 text-[var(--color-emerald-text)]"
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-bold text-[var(--color-text-primary)]">
                    {action.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Live Streaming Horizontal Cards */}
        <section aria-label="Live streaming" className="space-y-2.5">
          <div className="flex items-center justify-between px-3 sm:px-4">
            <h2 className="text-sm font-extrabold text-[var(--color-text-primary)]">
              Live Streaming
            </h2>
            <Link
              href="/stream"
              className="inline-flex items-center gap-0.5 text-xs font-bold text-[var(--color-emerald-text)] hover:underline"
            >
              <span>Watch all</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-3 pb-1 sm:px-4">
            {feed.streams
              .filter((s) => s.isLive)
              .map((stream) => (
                <Link
                  key={stream.id}
                  href="/stream"
                  className="group w-[248px] shrink-0 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] shadow-2xs transition-colors hover:border-[var(--color-emerald)]"
                >
                  <div className="relative flex h-28 items-center justify-center bg-gradient-to-br from-[#0F141E] via-[#1D3557] to-[#007532] p-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-[var(--color-navy-header)] shadow transition-transform group-hover:scale-105">
                      <Play className="h-5 w-5 fill-current pl-0.5" aria-hidden="true" />
                    </div>
                    <div className="absolute left-2.5 top-2.5">
                      <LiveBadge />
                    </div>
                    {stream.viewerCount && (
                      <span className="tabular-nums absolute bottom-2 right-2.5 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-bold text-white">
                        {stream.viewerCount.toLocaleString()} watching
                      </span>
                    )}
                  </div>
                  <div className="p-3">
                    <p className="truncate text-xs font-bold text-[var(--color-text-primary)]">
                      {stream.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--color-text-secondary)]">
                      {stream.subtitle}
                    </p>
                  </div>
                </Link>
              ))}
          </div>
        </section>

        {/* Live Streaming Tours Icon Row */}
        <section aria-label="Streaming tours" className="space-y-2.5">
          <div className="flex items-center justify-between px-3 sm:px-4">
            <h2 className="text-sm font-extrabold text-[var(--color-text-primary)]">
              Live Streaming Tours
            </h2>
            <Link
              href="/stream/tours"
              className="inline-flex items-center gap-0.5 text-xs font-bold text-[var(--color-emerald-text)] hover:underline"
            >
              <span>All tours</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-3 pb-1 sm:px-4">
            {feed.tours.map((tour) => (
              <Link
                key={tour.id}
                href={`/series/${tour.seriesId}`}
                className="flex w-[72px] shrink-0 flex-col items-center gap-1.5 text-center"
              >
                <div className="relative rounded-full p-0.5 ring-2 ring-[var(--color-emerald)]">
                  <EntityAvatar
                    label={tour.shortName}
                    color={tour.accentColor}
                    size="lg"
                  />
                  {tour.liveCount > 0 && (
                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-[var(--color-live-red)] px-1.5 py-0.5 text-[8px] font-extrabold uppercase text-white">
                      LIVE
                    </span>
                  )}
                </div>
                <span className="w-full truncate text-[10px] font-bold text-[var(--color-text-primary)]">
                  {tour.name}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Events & Stories Vertical Cards */}
        <section aria-label="Events and stories" className="space-y-2.5">
          <div className="flex items-center justify-between px-3 sm:px-4">
            <h2 className="text-sm font-extrabold text-[var(--color-text-primary)]">
              Events &amp; Stories
            </h2>
            <Link
              href="/stories"
              className="inline-flex items-center gap-0.5 text-xs font-bold text-[var(--color-emerald-text)] hover:underline"
            >
              <span>View reels</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto px-3 pb-1 sm:px-4">
            {feed.stories.map((story) => (
              <Link
                key={story.id}
                href="/stories"
                className="relative flex h-48 w-32 shrink-0 flex-col justify-between overflow-hidden rounded-[var(--radius-lg)] p-3 text-white shadow-sm"
                style={{
                  background: `linear-gradient(160deg, ${story.accentColor ?? "#0F141E"} 0%, #0F141E 100%)`,
                }}
              >
                <div className="flex items-center justify-between">
                  {story.isNew ? (
                    <span className="rounded-full bg-[var(--color-emerald)] px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-[var(--color-navy-header)]">
                      NEW
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="tabular-nums text-[10px] font-semibold text-white/80">
                    {story.durationSeconds}s
                  </span>
                </div>
                <div>
                  <p className="text-xs font-extrabold leading-snug">
                    {story.title}
                  </p>
                  <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-white/85">
                    <span>Watch</span>
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Top News Feed */}
        <section aria-label="Top news" className="space-y-2.5 px-3 sm:px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Newspaper
                className="h-4 w-4 text-[var(--color-emerald-text)]"
                aria-hidden="true"
              />
              <h2 className="text-sm font-extrabold text-[var(--color-text-primary)]">
                Top News
              </h2>
            </div>
            <Link
              href="/news"
              className="inline-flex items-center gap-0.5 text-xs font-bold text-[var(--color-emerald-text)] hover:underline"
            >
              <span>All news</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-divider)] md:grid-cols-3">
            {feed.news.slice(0, 3).map((article) => (
              <Link
                key={article.id}
                href="/news"
                className="block bg-[var(--color-canvas)] p-3.5 transition-colors hover:bg-[var(--color-surface-subtle)]"
              >
                <span className="rounded-full bg-[var(--color-mint-band)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--color-emerald-text)]">
                  {article.category}
                </span>
                <h3 className="mt-1.5 text-xs font-extrabold leading-snug text-[var(--color-text-primary)]">
                  {article.headline}
                </h3>
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[var(--color-text-secondary)]">
                  {article.summary}
                </p>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <BottomNav activeKey="home" />
    </div>
  );
}
