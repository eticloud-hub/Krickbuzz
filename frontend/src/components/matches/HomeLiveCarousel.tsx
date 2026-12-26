"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import { mergeWithDemoMatch, type CatalogMatch } from "@/lib/mock/catalogData";
import { MatchCard } from "./MatchCard";

export interface HomeLiveCarouselProps {
  initialMatches: CatalogMatch[];
}

export function HomeLiveCarousel({ initialMatches }: HomeLiveCarouselProps) {
  const [matches, setMatches] = useState<CatalogMatch[]>(initialMatches);

  useEffect(() => {
    let cancelled = false;

    api
      .listMatches()
      .then((res) => {
        if (cancelled) return;
        const merged = mergeWithDemoMatch(res.matches ?? []).filter(
          (m) => m.status === "live"
        );
        if (merged.length > 0) {
          setMatches(merged);
        }
      })
      .catch(() => {
        // Keep initial SSR fallback matches silently when backend is unreachable.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="no-scrollbar flex gap-3 overflow-x-auto px-3 pb-1 sm:px-4">
      {matches.map((match) => (
        <div key={match.id} className="w-[82vw] max-w-[330px] shrink-0">
          <MatchCard match={match} />
        </div>
      ))}
    </div>
  );
}
