"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, Newspaper } from "lucide-react";
import {
  AppHeader,
  BottomNav,
  EmptyState,
  LoadingSkeleton,
  PillFilterStrip,
} from "@/components/ui";
import { catalogApi } from "@/lib/api/catalog";
import type { NewsArticle } from "@/types/catalog";

const CATEGORIES = [
  { key: "all", label: "All" },
  { key: "Match Report", label: "Match Reports" },
  { key: "Rankings", label: "Rankings" },
  { key: "League", label: "League" },
  { key: "Women's Cricket", label: "Women's" },
] as const;

export default function NewsPage() {
  const router = useRouter();
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [category, setCategory] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    catalogApi.getNews().then((list) => {
      if (cancelled) return;
      setArticles(list);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(
    () =>
      category === "all"
        ? articles
        : articles.filter((a) => a.category === category),
    [articles, category]
  );

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-surface-subtle)] pb-20">
      <AppHeader
        title="Cricket News"
        subtitle="Top stories, reports & analysis"
        showBack
        backFallback="/home"
        showSearch
        onSearch={() => router.push("/search")}
        showNotifications={false}
      />

      <PillFilterStrip
        items={CATEGORIES}
        activeKey={category}
        onChange={setCategory}
        ariaLabel="Filter news by category"
      />

      <main className="flex-1 space-y-3 p-3 sm:p-4">
        {loading ? (
          <LoadingSkeleton variant="card" count={3} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Newspaper className="h-5 w-5" aria-hidden="true" />}
            title="No Articles Found"
            description="Try another category filter."
          />
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((article) => (
            <article
              key={article.id}
              className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[var(--color-mint-band)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--color-emerald-text)]">
                    {article.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--color-text-secondary)]">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {article.readTimeMinutes} min read
                  </span>
                </div>
                <h2 className="mt-2 text-sm font-extrabold leading-snug text-[var(--color-text-primary)]">
                  {article.headline}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--color-text-secondary)]">
                  {article.summary}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-[var(--color-divider)] pt-2.5 text-[11px]">
                <span className="font-semibold text-[var(--color-text-secondary)]">
                  By {article.author}
                </span>
                {article.relatedMatchId ? (
                  <Link
                    href={`/matches/${article.relatedMatchId}`}
                    className="font-bold text-[var(--color-emerald-text)] hover:underline"
                  >
                    Open Match →
                  </Link>
                ) : article.relatedSeriesId ? (
                  <Link
                    href={`/series/${article.relatedSeriesId}`}
                    className="font-bold text-[var(--color-emerald-text)] hover:underline"
                  >
                    View Series →
                  </Link>
                ) : null}
              </div>
            </article>
          ))}
          </div>
        )}
      </main>

      <BottomNav activeKey="more" />
    </div>
  );
}
