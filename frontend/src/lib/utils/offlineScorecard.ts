import type { ScoreboardSnapshot } from "@/types/contract";

export interface CachedScorecardSnapshot extends ScoreboardSnapshot {
  updatedAt: string;
}

const PREFIX = "krickbuzz_scoreboard_cache_v1:";

export function saveCachedScoreboard(
  matchId: string,
  snapshot: ScoreboardSnapshot
): void {
  if (typeof window === "undefined" || !matchId) return;
  try {
    const payload: CachedScorecardSnapshot = {
      runs: snapshot.runs,
      wickets: snapshot.wickets,
      overs: snapshot.overs,
      legalBalls: snapshot.legalBalls,
      runRate: snapshot.runRate,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(`${PREFIX}${matchId}`, JSON.stringify(payload));
  } catch {
    // Ignore quota or private mode errors
  }
}

export function loadCachedScoreboard(
  matchId: string
): CachedScorecardSnapshot | null {
  if (typeof window === "undefined" || !matchId) return null;
  try {
    const raw = window.localStorage.getItem(`${PREFIX}${matchId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedScorecardSnapshot>;
    if (
      typeof parsed.runs === "number" &&
      typeof parsed.wickets === "number" &&
      typeof parsed.overs === "string" &&
      typeof parsed.legalBalls === "number" &&
      typeof parsed.runRate === "number"
    ) {
      return {
        runs: parsed.runs,
        wickets: parsed.wickets,
        overs: parsed.overs,
        legalBalls: parsed.legalBalls,
        runRate: parsed.runRate,
        updatedAt:
          typeof parsed.updatedAt === "string"
            ? parsed.updatedAt
            : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}
