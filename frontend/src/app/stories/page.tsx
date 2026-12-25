"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Heart,
  Share2,
} from "lucide-react";
import { LoadingSkeleton } from "@/components/ui";
import { catalogApi } from "@/lib/api/catalog";
import type { StoryReel } from "@/types/catalog";

export default function StoriesPage() {
  const router = useRouter();
  const [stories, setStories] = useState<StoryReel[]>([]);
  const [index, setIndex] = useState(0);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    catalogApi.getStories().then((list) => {
      if (cancelled) return;
      setStories(list);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const current = stories[index];
  const isLiked = current ? Boolean(likedIds[current.id]) : false;

  function toggleLike() {
    if (!current) return;
    setLikedIds((prev) => ({ ...prev, [current.id]: !prev[current.id] }));
  }

  function handleShare() {
    setShareToast("Story link copied (demo)!");
    setTimeout(() => setShareToast(null), 2000);
  }

  if (loading || !current) {
    return (
      <div className="min-h-dvh bg-[var(--color-navy-header)] p-4">
        <LoadingSkeleton variant="card" count={2} />
      </div>
    );
  }

  return (
    <div
      className="on-dark relative flex min-h-dvh flex-col justify-between overflow-hidden p-4 text-white"
      style={{
        background: `linear-gradient(170deg, ${current.accentColor ?? "#0F141E"} 0%, #0F141E 85%)`,
      }}
    >
      {/* Top Progress & Back Bar */}
      <div className="space-y-3">
        <div className="flex gap-1.5">
          {stories.map((s, idx) => (
            <div
              key={s.id}
              className={`h-1 flex-1 rounded-full ${
                idx <= index ? "bg-[var(--color-emerald)]" : "bg-white/25"
              }`}
            />
          ))}
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                router.back();
              } else {
                router.push("/home");
              }
            }}
            aria-label="Close stories"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/30 text-white hover:bg-black/50"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="tabular-nums rounded-full bg-black/30 px-3 py-1 text-[11px] font-bold">
            {index + 1} / {stories.length} • {current.durationSeconds}s
          </span>
        </div>
      </div>

      {/* Center Content */}
      <div className="my-auto py-12 text-center">
        <span className="rounded-full bg-[var(--color-emerald)] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--color-navy-header)]">
          Events &amp; Stories
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {current.title}
        </h1>
        {current.caption && (
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-white/85">
            {current.caption}
          </p>
        )}
        {current.matchId && (
          <Link
            href={`/matches/${current.matchId}`}
            className="mt-6 inline-flex rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[var(--color-navy-header)]"
          >
            Open Live Match
          </Link>
        )}
      </div>

      {/* Bottom Actions & Navigation */}
      <div className="space-y-3">
        {shareToast && (
          <div
            role="status"
            className="rounded-full bg-black/60 px-4 py-1.5 text-center text-xs font-semibold text-white"
          >
            {shareToast}
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleLike}
              aria-label={isLiked ? "Unlike story" : "Like story"}
              aria-pressed={isLiked}
              className={`inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors ${
                isLiked
                  ? "bg-[var(--color-live-red)] text-white"
                  : "bg-black/35 text-white hover:bg-black/55"
              }`}
            >
              <Heart
                className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`}
                aria-hidden="true"
              />
              <span>{isLiked ? "Liked" : "Like"}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label="Share story"
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-black/35 px-4 text-xs font-bold text-white hover:bg-black/55"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Share</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
              aria-label="Previous story"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/35 text-white disabled:opacity-40"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={index === stories.length - 1}
              onClick={() =>
                setIndex((prev) => Math.min(stories.length - 1, prev + 1))
              }
              aria-label="Next story"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/35 text-white disabled:opacity-40"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
