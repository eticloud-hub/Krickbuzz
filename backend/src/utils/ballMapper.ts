export interface CanonicalBall {
  matchId: string;
  seq: number;
  innings: number;
  over: number;
  ballInOver: number;
  batter: string;
  bowler: string;
  runsBatter: number;
  runsExtra: number;
  extraType: string;
  isLegal: boolean;
  isWicket: boolean;
  wicketType: string | null;
  commentary: string | null;
  createdAt: string;
}

function toSafeNumber(value: unknown, fallback = 0): number {
  const num = Number(value ?? fallback);
  return Number.isFinite(num) ? num : fallback;
}

function toIsoString(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value.trim()) return value;
  return new Date().toISOString();
}

/**
 * Maps a PostgreSQL `balls` row (snake_case) to the canonical camelCase API/WS shape
 * with strictly coerced numeric and boolean fields.
 */
export function mapDbBallRow(row: Record<string, unknown>): CanonicalBall {
  return {
    matchId: String(row.match_id ?? row.matchId ?? ""),
    seq: toSafeNumber(row.seq, 0),
    innings: toSafeNumber(row.innings, 1),
    over: toSafeNumber(row.over, 0),
    ballInOver: toSafeNumber(row.ball_in_over ?? row.ballInOver, 0),
    batter: String(row.batter ?? ""),
    bowler: String(row.bowler ?? ""),
    runsBatter: toSafeNumber(row.runs_batter ?? row.runsBatter, 0),
    runsExtra: toSafeNumber(row.runs_extra ?? row.runsExtra, 0),
    extraType: String(row.extra_type ?? row.extraType ?? "none"),
    isLegal: Boolean(row.is_legal ?? row.isLegal),
    isWicket: Boolean(row.is_wicket ?? row.isWicket),
    wicketType:
      typeof row.wicket_type === "string"
        ? row.wicket_type
        : typeof row.wicketType === "string"
          ? row.wicketType
          : null,
    commentary:
      typeof row.commentary === "string" ? row.commentary : null,
    createdAt: toIsoString(row.created_at ?? row.createdAt),
  };
}
