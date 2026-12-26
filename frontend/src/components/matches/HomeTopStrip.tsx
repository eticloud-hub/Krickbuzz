"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api/client";
import {
  DEMO_MATCH,
  mergeWithDemoMatch,
  type CatalogMatch,
} from "@/lib/mock/catalogData";

export function HomeTopStrip() {
  const [matches, setMatches] = useState<CatalogMatch[]>([DEMO_MATCH]);

  useEffect(() => {
    let cancelled = false;

    api
      .listMatches()
      .then((res) => {
        if (cancelled) return;
        const rows = res.matches ?? [];
        const merged = mergeWithDemoMatch(rows);
        // Feature demo + live scored + upcoming real matches (max 8 pills)
        const active = merged.filter(
          (m) => m.id === "demo" || m.status === "live" || m.status === "upcoming"
        );
        const list = active.length > 0 ? active.slice(0, 8) : merged.slice(0, 8);
        if (list.length > 0) {
          setMatches(list);
        }
      })
      .catch(() => {
        // Keep demo pill cleanly when backend is unreachable
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section
      aria-label="Today's featured matches"
      className="on-dark border-b border-white/10 bg-[var(--color-navy-header)] px-3 pb-3 pt-1 sm:px-4"
    >
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
        <span className="shrink-0 rounded-full bg-[var(--color-emerald)] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--color-navy-header)]">
          Today
        </span>
        {matches.map((m) => (
          <Link
            key={m.id}
            href={`/matches/${m.id}`}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/15 bg-[var(--color-navy-surface)] px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:border-[var(--color-emerald)]"
          >
            {m.status === "live" && (
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[var(--color-live-red)]"
              />
            )}
            <span>{m.shortTitle ?? m.title}</span>
            {m.id === "demo" ? (
              <span className="text-[9px] font-bold uppercase text-[var(--color-emerald)]">
                DEMO
              </span>
            ) : m.status === "live" ? (
              <span className="text-[9px] font-bold uppercase text-[var(--color-live-red)]">
                LIVE
              </span>
            ) : null}
          </Link>
        ))}
      </div>
    </section>
  );
}
