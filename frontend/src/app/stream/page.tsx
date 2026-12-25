"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Play, Radio, Tv } from "lucide-react";
import {
  AppHeader,
  BottomNav,
  CountdownChips,
  EmptyState,
  LiveBadge,
  LoadingSkeleton,
  UnderlineTabs,
} from "@/components/ui";
import { catalogApi } from "@/lib/api/catalog";
import type { StreamItem } from "@/types/catalog";

type StreamTab = "ongoing" | "upcoming";
type StreamQuality = "LOW-1" | "LOW-2" | "HD-1" | "HD-2";

const STREAM_TABS = [
  { key: "ongoing", label: "Ongoing" },
  { key: "upcoming", label: "Upcoming" },
] as const;

const QUALITY_OPTIONS: readonly StreamQuality[] = [
  "LOW-1",
  "LOW-2",
  "HD-1",
  "HD-2",
];

export default function StreamPage() {
  const router = useRouter();
  const [tab, setTab] = useState<StreamTab>("ongoing");
  const [quality, setQuality] = useState<StreamQuality>("HD-1");
  const [streams, setStreams] = useState<StreamItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>("stream-demo");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    catalogApi.getStreams().then((list) => {
      if (cancelled) return;
      setStreams(list);
      const firstLive = list.find((s) => s.isLive);
      if (firstLive) setSelectedId(firstLive.id);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const ongoing = streams.filter((s) => s.isLive);
  const upcoming = streams.filter((s) => !s.isLive);
  const activeStream =
    ongoing.find((s) => s.id === selectedId) ?? ongoing[0] ?? null;

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <AppHeader
        title="Live Streaming"
        subtitle="Multi-quality match streams"
        showSearch
        onSearch={() => router.push("/search")}
        showNotifications={false}
        rightSlot={
          <Link
            href="/stream/tours"
            className="rounded-full border border-white/20 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/10"
          >
            Tours
          </Link>
        }
      />

      <UnderlineTabs
        tabs={STREAM_TABS}
        activeKey={tab}
        onChange={setTab}
        ariaLabel="Stream schedule tabs"
      />

      <main className="flex-1 space-y-4 p-3 sm:p-4">
        {loading ? (
          <LoadingSkeleton variant="card" count={3} />
        ) : tab === "ongoing" ? (
          ongoing.length === 0 ? (
            <EmptyState
              icon={<Tv className="h-5 w-5" aria-hidden="true" />}
              title="No Live Streams Right Now"
              description="Check the Upcoming tab for scheduled broadcast start times."
            />
          ) : (
            <>
              {/* Active Player Placeholder */}
              {activeStream && (
                <section className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] shadow-sm">
                  <div className="relative flex aspect-video w-full flex-col items-center justify-center bg-gradient-to-br from-[#0F141E] via-[#1D3557] to-[#007532] p-4 text-center text-white">
                    {/* Stylized cricket pitch graphic */}
                    <svg
                      viewBox="0 0 240 60"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full opacity-20"
                      aria-hidden="true"
                    >
                      <rect x="75" y="18" width="90" height="32" rx="4" fill="#EAF6EF" />
                      <line x1="88" y1="18" x2="88" y2="50" stroke="#00B14F" strokeWidth="2" />
                      <line x1="152" y1="18" x2="152" y2="50" stroke="#00B14F" strokeWidth="2" />
                    </svg>

                    <div className="absolute left-3 top-3 flex items-center gap-2">
                      <LiveBadge />
                      <span className="rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-bold">
                        {quality}
                      </span>
                    </div>

                    {activeStream.viewerCount && (
                      <span className="tabular-nums absolute right-3 top-3 rounded-full bg-black/50 px-2 py-0.5 text-[10px] font-bold">
                        {activeStream.viewerCount.toLocaleString()} watching
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        router.push(`/matches/${activeStream.matchId ?? "demo"}`)
                      }
                      aria-label="Open live match centre"
                      className="relative z-10 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-emerald)] text-[var(--color-navy-header)] shadow-lg transition-transform hover:scale-105"
                    >
                      <Play className="h-6 w-6 fill-current pl-0.5" aria-hidden="true" />
                    </button>
                    <p className="relative z-10 mt-3 text-xs font-semibold text-white/90">
                      Demo stream player • Tap play for live ball-by-ball centre
                    </p>
                  </div>

                  {/* Quality Selector Pills */}
                  <div className="border-b border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-3.5 py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
                        Stream Quality
                      </span>
                      <div
                        role="group"
                        aria-label="Select stream quality"
                        className="flex gap-1.5"
                      >
                        {QUALITY_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            aria-pressed={quality === opt}
                            onClick={() => setQuality(opt)}
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors ${
                              quality === opt
                                ? "bg-[var(--color-emerald-dark)] text-white"
                                : "border border-[var(--color-mint-border)] bg-white text-[var(--color-text-primary)]"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 p-3.5">
                    <div className="min-w-0">
                      <h1 className="truncate text-sm font-extrabold text-[var(--color-text-primary)]">
                        {activeStream.title}
                      </h1>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        {activeStream.subtitle}
                      </p>
                    </div>
                    <Link
                      href={`/matches/${activeStream.matchId ?? "demo"}`}
                      className="rounded-full bg-[var(--color-navy-header)] px-3.5 py-1.5 text-[11px] font-bold text-white"
                    >
                      Live Score
                    </Link>
                  </div>
                </section>
              )}

              {/* More Live Matches */}
              <section className="space-y-2.5">
                <h2 className="text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  More Live Matches
                </h2>
                <div className="space-y-2.5">
                  {ongoing.map((item) => {
                    const isActive = item.id === activeStream?.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        className={`flex w-full items-center gap-3 rounded-[var(--radius-lg)] border bg-[var(--color-canvas)] p-3 text-left transition-colors ${
                          isActive
                            ? "border-[var(--color-emerald-dark)] bg-[var(--color-mint-band)]/40"
                            : "border-[var(--color-divider)] hover:border-[var(--color-emerald)]"
                        }`}
                      >
                        <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-navy-header)] text-white">
                          <Radio className="h-5 w-5 text-[var(--color-emerald)]" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-[var(--color-text-primary)]">
                            {item.title}
                          </p>
                          <p className="truncate text-[11px] text-[var(--color-text-secondary)]">
                            {item.subtitle}
                          </p>
                        </div>
                        <LiveBadge />
                      </button>
                    );
                  })}
                </div>
              </section>
            </>
          )
        ) : upcoming.length === 0 ? (
          <EmptyState
            title="No Upcoming Streams"
            description="Check back soon for upcoming match broadcasts."
          />
        ) : (
          <div className="space-y-3">
            {upcoming.map((item, idx) => (
              <div
                key={item.id}
                className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-[var(--color-text-primary)]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--color-text-secondary)]">
                      {item.subtitle}
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--color-mint-band)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--color-emerald-text)]">
                    Upcoming
                  </span>
                </div>
                <div className="mt-3">
                  <CountdownChips
                    items={
                      idx === 0
                        ? [
                            { value: "18", label: "HRS" },
                            { value: "24", label: "MIN" },
                            { value: "10", label: "SEC" },
                          ]
                        : [
                            { value: "01", label: "DAY" },
                            { value: "14", label: "HRS" },
                            { value: "40", label: "MIN" },
                          ]
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <BottomNav activeKey="stream" />
    </div>
  );
}
