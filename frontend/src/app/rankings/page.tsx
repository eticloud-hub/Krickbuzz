"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import {
  AppHeader,
  BottomNav,
  EmptyState,
  LoadingSkeleton,
  PillFilterStrip,
  UnderlineTabs,
} from "@/components/ui";
import { EntityAvatar } from "@/components/ui/EntityAvatar";
import { catalogApi } from "@/lib/api/catalog";
import {
  RANKINGS_SNAPSHOT_DATE,
  type ExtendedRankingRow,
  type RankingCategory,
  type RankingGender,
} from "@/lib/mock/showcaseData";
import type { MatchFormat } from "@/types/contract";

const CATEGORY_TABS: readonly { key: RankingCategory; label: string }[] = [
  { key: "teams", label: "Team" },
  { key: "batting", label: "Batsman" },
  { key: "bowling", label: "Bowler" },
  { key: "all_rounders", label: "All-Rounder" },
];

const GENDER_OPTIONS: readonly { key: RankingGender; label: string }[] = [
  { key: "men", label: "Men" },
  { key: "women", label: "Women" },
];

export default function RankingsPage() {
  const router = useRouter();
  const [category, setCategory] = useState<RankingCategory>("teams");
  const [gender, setGender] = useState<RankingGender>("men");
  const [format, setFormat] = useState<MatchFormat>("ODI");
  const [allRows, setAllRows] = useState<ExtendedRankingRow[]>([]);
  const [loading, setLoading] = useState(true);

  const availableFormats: readonly MatchFormat[] =
    gender === "men" ? ["ODI", "T20", "TEST"] : ["ODI", "T20"];

  const effectiveFormat: MatchFormat =
    gender === "women" && format === "TEST" ? "ODI" : format;

  useEffect(() => {
    let cancelled = false;
    catalogApi
      .getRankingsByGenderAndFormat(gender, effectiveFormat)
      .then((rows) => {
        if (cancelled) return;
        setAllRows(rows);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [gender, effectiveFormat]);

  const activeList = allRows.filter((r) => r.category === category);
  const topThree = activeList.slice(0, 3);

  function getEntityHref(row: ExtendedRankingRow): string {
    return row.category === "teams"
      ? `/teams/${row.entityId}`
      : `/players/${row.entityId}`;
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <AppHeader
        title="ICC Rankings"
        subtitle={`${gender === "men" ? "Men's" : "Women's"} ${effectiveFormat} Leaderboard`}
        showBack
        onBack={() => router.push("/more")}
        showSearch={false}
        showNotifications={false}
      />

      <UnderlineTabs
        tabs={CATEGORY_TABS}
        activeKey={category}
        onChange={setCategory}
        ariaLabel="Ranking categories"
        variant="navy"
      />

      <PillFilterStrip
        items={GENDER_OPTIONS}
        activeKey={gender}
        onChange={(g) => {
          setGender(g);
          if (g === "women" && format === "TEST") {
            setFormat("ODI");
          }
        }}
        ariaLabel="Gender filter"
      />

      <main className="flex-1 space-y-4 p-3 sm:p-4">
        {/* Format Toggle Pills + Snapshot label */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Format filter"
            className="flex gap-2"
          >
            {availableFormats.map((fmt) => (
              <button
                key={fmt}
                type="button"
                aria-pressed={effectiveFormat === fmt}
                onClick={() => setFormat(fmt)}
                className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
                  effectiveFormat === fmt
                    ? "bg-[var(--color-navy-header)] text-white"
                    : "border border-[var(--color-divider-strong)] bg-white text-[var(--color-text-primary)] hover:border-[var(--color-emerald)]"
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
          <span className="rounded-full border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-2.5 py-1 text-[10px] font-bold text-[var(--color-emerald-text)]">
            Snapshot updated: {RANKINGS_SNAPSHOT_DATE}
          </span>
        </div>

        {loading ? (
          <div className="space-y-4">
            <LoadingSkeleton variant="podium" count={1} />
            <LoadingSkeleton variant="table" count={1} />
          </div>
        ) : activeList.length === 0 ? (
          <EmptyState
            title="No Rankings Available"
            description="Try switching gender or format."
          />
        ) : (
          <div
            key={`${category}-${gender}-${effectiveFormat}`}
            className="tab-panel-enter space-y-4"
          >
            {/* Overview Podium Cards (#1, #2, #3) */}
            <section className="rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  Top 3 Podium
                </h2>
                <a
                  href="#full-ranked-table"
                  className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[var(--color-emerald-text)] hover:underline"
                >
                  View List <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {topThree.map((entry) => (
                  <Link
                    key={`${entry.category}-${entry.entityId}-${entry.rank}`}
                    href={getEntityHref(entry)}
                    className={`flex flex-col items-center rounded-[var(--radius-md)] border p-3 text-center transition-colors hover:border-[var(--color-emerald)] ${
                      entry.rank === 1
                        ? "border-[var(--color-mint-border)] bg-[var(--color-mint-band)]"
                        : "border-[var(--color-divider)] bg-[var(--color-surface-subtle)]"
                    }`}
                  >
                    <span
                      className={`tabular-nums mb-1.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        entry.rank === 1
                          ? "bg-[var(--color-emerald-dark)] text-white"
                          : entry.rank === 2
                            ? "bg-[#1D3557] text-white"
                            : "bg-[#D9A441] text-[#0F141E]"
                      }`}
                    >
                      #{entry.rank}
                    </span>
                    <EntityAvatar
                      label={entry.teamShortName}
                      color={entry.rank === 1 ? "#008A3D" : "#1D3557"}
                      size="md"
                    />
                    <p className="mt-1.5 w-full truncate text-[11px] font-extrabold text-[var(--color-text-primary)]">
                      {entry.name}
                    </p>
                    <p className="tabular-nums text-[10px] font-bold text-[var(--color-emerald-text)]">
                      {entry.rating} pts
                    </p>
                  </Link>
                ))}
              </div>
            </section>

            {/* Full Ranked Table */}
            <section
              id="full-ranked-table"
              className="scroll-mt-16 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)]"
            >
              <div className="border-b border-[var(--color-divider)] bg-[var(--color-navy-header)] px-3.5 py-2.5 text-xs font-extrabold uppercase tracking-wide text-white">
                Full Ranked Table
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-[320px] w-full text-left text-xs">
                  <thead className="border-b border-[var(--color-divider)] bg-[var(--color-surface-subtle)] text-[10px] font-bold uppercase text-[var(--color-text-secondary)]">
                    <tr>
                      <th className="px-3.5 py-2">Pos</th>
                      <th className="px-2 py-2">
                        {category === "teams" ? "Team" : "Player"}
                      </th>
                      {category === "teams" && (
                        <>
                          <th className="px-2 py-2 text-right">Mat</th>
                          <th className="px-2 py-2 text-right">Pts</th>
                        </>
                      )}
                      <th className="px-3.5 py-2 text-right">Rating</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums divide-y divide-[var(--color-divider)]">
                    {activeList.map((row) => (
                      <tr key={`${row.entityId}-${row.rank}`}>
                        <td className="px-3.5 py-2.5 font-extrabold text-[var(--color-text-primary)]">
                          {row.rank}
                        </td>
                        <td className="px-2 py-2.5">
                          <Link
                            href={getEntityHref(row)}
                            className="font-bold text-[var(--color-text-primary)] hover:text-[var(--color-emerald-text)]"
                          >
                            {row.name}{" "}
                            <span className="text-[11px] font-medium text-[var(--color-text-secondary)]">
                              ({row.teamShortName})
                            </span>
                          </Link>
                        </td>
                        {category === "teams" && (
                          <>
                            <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                              {row.matches ?? "—"}
                            </td>
                            <td className="px-2 py-2.5 text-right text-[var(--color-text-secondary)]">
                              {row.points?.toLocaleString() ?? "—"}
                            </td>
                          </>
                        )}
                        <td className="px-3.5 py-2.5 text-right font-extrabold text-[var(--color-emerald-text)]">
                          {row.rating}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>

      <BottomNav activeKey="more" />
    </div>
  );
}
