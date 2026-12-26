import React from "react";
import Link from "next/link";
import { Award, MapPin } from "lucide-react";
import { CountdownChips, LiveBadge } from "@/components/ui";
import type { CatalogMatch } from "@/lib/mock/catalogData";

const TEAM_COLOR_MAP: Record<string, string> = {
  IND: "#2563EB",
  "IND-W": "#2563EB",
  AUS: "#D9A441",
  "AUS-W": "#D9A441",
  ENG: "#E51937",
  SA: "#008A3D",
  NZ: "#0F141E",
  PAK: "#007532",
  MI: "#1D3557",
  CSK: "#D9A441",
  KKR: "#3B0764",
  RCB: "#B91C1C",
  MUM: "#1D3557",
  KAR: "#0F766E",
};

function getBadgeTextColor(shortName: string): string {
  const darkText = shortName === "AUS" || shortName === "AUS-W" || shortName === "CSK";
  return darkText ? "#0F141E" : "#FFFFFF";
}

function TeamAvatar({ shortName }: { shortName: string }) {
  const bg = TEAM_COLOR_MAP[shortName] ?? "#1D3557";
  const fg = getBadgeTextColor(shortName);
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[9px] font-extrabold tracking-tight"
      style={{ backgroundColor: bg, color: fg }}
    >
      {shortName.slice(0, 3)}
    </span>
  );
}

export interface MatchCardProps {
  match: CatalogMatch;
}

export function MatchCard({ match }: MatchCardProps) {
  const isLive = match.status === "live";
  const isUpcoming = match.status === "upcoming";
  const isCompleted = match.status === "completed";

  return (
    <Link
      href={`/matches/${match.id}`}
      className="block rounded-[var(--radius-lg)] border border-[var(--color-divider)] bg-[var(--color-canvas)] p-3.5 shadow-2xs transition-all hover:border-[var(--color-emerald)] hover:shadow-sm"
    >
      {/* Top Meta Row */}
      <div className="flex items-start justify-between gap-2 border-b border-[var(--color-divider)] pb-2.5">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
            {match.seriesName ?? match.title}
          </p>
          {match.venue && (
            <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-[var(--color-text-secondary)]">
              <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{match.venue}</span>
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {isLive ? (
            <LiveBadge label="LIVE" />
          ) : isUpcoming ? (
            <span className="rounded-full bg-[var(--color-mint-band)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--color-emerald-text)]">
              {match.format ?? "UPCOMING"}
            </span>
          ) : (
            <span className="rounded-full bg-[var(--color-surface-muted)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-primary)]">
              RESULT
            </span>
          )}
          {match.id === "demo" || match.source === "simulator" ? (
            <span className="rounded-full border border-[var(--color-mint-border)] bg-[var(--color-mint-band)] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-[var(--color-emerald-text)]">
              LIVE DEMO SIMULATOR • 3s
            </span>
          ) : match.source === "live_api" ? (
            <span className="rounded-full bg-[var(--color-navy-header)] px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-[var(--color-emerald)]">
              LIVE FEED • CricketData
            </span>
          ) : null}
        </div>
      </div>

      {/* Team Rows */}
      <div className="mt-3 space-y-2.5">
        {[match.teamA, match.teamB].map((team) => (
          <div
            key={team.shortName}
            className="flex items-center justify-between gap-3"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <TeamAvatar shortName={team.shortName} />
              <span className="truncate text-sm font-bold text-[var(--color-text-primary)]">
                {team.name}
              </span>
            </div>
            <div className="tabular-nums shrink-0 text-right">
              {team.score ? (
                <div className="flex items-baseline gap-1.5">
                  <span className="text-sm font-extrabold text-[var(--color-text-primary)]">
                    {team.score}
                  </span>
                  {team.overs && (
                    <span className="text-[11px] font-medium text-[var(--color-text-secondary)]">
                      ({team.overs})
                    </span>
                  )}
                </div>
              ) : (
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                  —
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Footer Status / Countdown / POTM */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-divider)] pt-2.5">
        {match.statusText && (
          <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--color-info-teal-text)]">
            {match.statusText}
          </p>
        )}

        {isUpcoming && match.countdown && (
          <CountdownChips items={match.countdown} />
        )}

        {isCompleted && match.playerOfTheMatch && (
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
            <Award
              className="h-3.5 w-3.5 shrink-0 text-[var(--color-emerald-text)]"
              aria-hidden="true"
            />
            <span>POTM: {match.playerOfTheMatch}</span>
          </p>
        )}
      </div>
    </Link>
  );
}
