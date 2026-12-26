import type { Ball, ExtraType, ScoreboardSnapshot } from "@/types/contract";

export interface ExtrasBreakdown {
  total: number;
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  penalties: number;
}

export interface BattingCardRow {
  name: string;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  dismissalText: string;
}

export interface BowlingCardRow {
  name: string;
  legalBalls: number;
  overs: string;
  maidens: number;
  runsConceded: number;
  wickets: number;
  economy: number;
}

export interface FallOfWicket {
  wicketNumber: number;
  score: number;
  overs: string;
  batter: string;
  bowler: string;
  wicketType: string | null;
  seq: number;
}

export interface ComputedScoreboard extends ScoreboardSnapshot {
  lastTenBalls: Ball[];
  battingCard: BattingCardRow[];
  bowlingCard: BowlingCardRow[];
  fallOfWickets: FallOfWicket[];
  extras: ExtrasBreakdown;
}

/**
 * Normalizes extra type string checks so legal deliveries are strictly
 * non-wide and non-no-ball deliveries.
 */
export function isLegalDelivery(extraType: ExtraType): boolean {
  return extraType !== "wide" && extraType !== "no_ball";
}

export function formatOvers(legalBalls: number): string {
  const safeBalls = Math.max(0, Math.floor(legalBalls));
  const completedOvers = Math.floor(safeBalls / 6);
  const remainingBalls = safeBalls % 6;
  return `${completedOvers}.${remainingBalls}`;
}

export function formatRunRate(rate: number): string {
  return Number.isFinite(rate) ? rate.toFixed(2) : "0.00";
}

function isBowlerCreditedWicket(wicketType: string | null): boolean {
  if (!wicketType) return true;
  const normalized = wicketType.trim().toLowerCase().replace(/[\s-]+/g, "_");
  return (
    normalized !== "run_out" &&
    normalized !== "retired_out" &&
    normalized !== "retired_hurt" &&
    normalized !== "obstructing_the_field" &&
    normalized !== "timed_out"
  );
}

function toSafeNum(value: unknown, fallback = 0): number {
  const num = Number(value ?? fallback);
  return Number.isFinite(num) && !Number.isNaN(num) ? num : fallback;
}

const VALID_EXTRA_TYPES = new Set<string>([
  "none",
  "wide",
  "no_ball",
  "bye",
  "leg_bye",
  "penalty",
]);

/**
 * Safely normalizes any REST or WebSocket ball payload into the canonical camelCase
 * `Ball` shape, falling back to snake_case fields and coercing numbers/booleans to
 * prevent `NaN` propagation anywhere in the scoreboard UI.
 */
export function normalizeBall(raw: unknown): Ball {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const extraRaw = r.extraType ?? r.extra_type ?? "none";
  const extraStr = typeof extraRaw === "string" ? extraRaw : "none";
  const extraType: ExtraType = VALID_EXTRA_TYPES.has(extraStr)
    ? (extraStr as ExtraType)
    : "none";

  const wicketRaw = r.wicketType ?? r.wicket_type;
  const wicketType = typeof wicketRaw === "string" ? wicketRaw : null;

  const isLegalRaw = r.isLegal ?? r.is_legal;
  const isLegal =
    typeof isLegalRaw === "boolean" ? isLegalRaw : isLegalDelivery(extraType);

  const createdRaw = r.createdAt ?? r.created_at;
  const createdAt =
    typeof createdRaw === "string" && createdRaw.trim()
      ? createdRaw
      : new Date().toISOString();

  return {
    matchId: String(r.matchId ?? r.match_id ?? ""),
    seq: toSafeNum(r.seq, 0),
    innings: toSafeNum(r.innings, 1),
    over: toSafeNum(r.over, 0),
    ballInOver: toSafeNum(r.ballInOver ?? r.ball_in_over, 0),
    batter: String(r.batter ?? ""),
    bowler: String(r.bowler ?? ""),
    runsBatter: toSafeNum(r.runsBatter ?? r.runs_batter, 0),
    runsExtra: toSafeNum(r.runsExtra ?? r.runs_extra, 0),
    extraType,
    isLegal,
    isWicket: Boolean(r.isWicket ?? r.is_wicket),
    wicketType,
    commentary: typeof r.commentary === "string" ? r.commentary : "",
    createdAt,
  };
}

/**
 * Pure deterministic scoreboard calculator derived solely from a ball list.
 * - Deduplicates by `seq` and sorts chronologically by `seq`.
 * - Counts only non-wide, non-no-ball deliveries as legal balls.
 */
export function computeScoreboard(balls: readonly Ball[]): ComputedScoreboard {
  // Normalize & deduplicate deterministically by sequence number, keeping latest copy
  const bySeq = new Map<number, Ball>();
  for (const rawBall of balls) {
    const ball = normalizeBall(rawBall);
    bySeq.set(ball.seq, ball);
  }
  const ordered = Array.from(bySeq.values()).sort((a, b) => a.seq - b.seq);

  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;

  const extras: ExtrasBreakdown = {
    total: 0,
    wides: 0,
    noBalls: 0,
    byes: 0,
    legByes: 0,
    penalties: 0,
  };

  const batterMap = new Map<
    string,
    {
      name: string;
      runs: number;
      ballsFaced: number;
      fours: number;
      sixes: number;
      isOut: boolean;
      dismissalText: string;
    }
  >();

  const bowlerMap = new Map<
    string,
    {
      name: string;
      legalBalls: number;
      runsConceded: number;
      wickets: number;
    }
  >();

  // Track bowler overs for accurate maiden calculation: `${bowler}::${innings}::${over}`
  const bowlerOverStats = new Map<
    string,
    { bowler: string; legalBalls: number; runsConceded: number }
  >();

  const fallOfWickets: FallOfWicket[] = [];

  for (const ball of ordered) {
    const legal = isLegalDelivery(ball.extraType);
    const totalBallRuns = ball.runsBatter + ball.runsExtra;

    runs += totalBallRuns;
    if (legal) {
      legalBalls += 1;
    }

    // Extras breakdown
    if (ball.runsExtra > 0) {
      extras.total += ball.runsExtra;
      switch (ball.extraType) {
        case "wide":
          extras.wides += ball.runsExtra;
          break;
        case "no_ball":
          extras.noBalls += ball.runsExtra;
          break;
        case "bye":
          extras.byes += ball.runsExtra;
          break;
        case "leg_bye":
          extras.legByes += ball.runsExtra;
          break;
        case "penalty":
          extras.penalties += ball.runsExtra;
          break;
        default:
          break;
      }
    }

    // Batter card
    let batter = batterMap.get(ball.batter);
    if (!batter) {
      batter = {
        name: ball.batter,
        runs: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
        isOut: false,
        dismissalText: "not out",
      };
      batterMap.set(ball.batter, batter);
    }

    batter.runs += ball.runsBatter;
    if (ball.extraType !== "wide") {
      batter.ballsFaced += 1;
    }
    if (ball.runsBatter === 4) {
      batter.fours += 1;
    } else if (ball.runsBatter === 6) {
      batter.sixes += 1;
    }

    // Bowler card (byes, leg-byes, penalties are not charged to the bowler)
    let bowler = bowlerMap.get(ball.bowler);
    if (!bowler) {
      bowler = {
        name: ball.bowler,
        legalBalls: 0,
        runsConceded: 0,
        wickets: 0,
      };
      bowlerMap.set(ball.bowler, bowler);
    }

    const bowlerExtras =
      ball.extraType === "wide" || ball.extraType === "no_ball"
        ? ball.runsExtra
        : 0;
    const bowlerRuns = ball.runsBatter + bowlerExtras;

    if (legal) {
      bowler.legalBalls += 1;
    }
    bowler.runsConceded += bowlerRuns;

    const overKey = `${ball.bowler}::${ball.innings}::${ball.over}`;
    let overStat = bowlerOverStats.get(overKey);
    if (!overStat) {
      overStat = { bowler: ball.bowler, legalBalls: 0, runsConceded: 0 };
      bowlerOverStats.set(overKey, overStat);
    }
    if (legal) {
      overStat.legalBalls += 1;
    }
    overStat.runsConceded += bowlerRuns;

    // Wickets & Fall of Wickets
    if (ball.isWicket) {
      wickets += 1;
      batter.isOut = true;
      batter.dismissalText = ball.wicketType
        ? `${ball.wicketType} b ${ball.bowler}`
        : `out b ${ball.bowler}`;

      if (isBowlerCreditedWicket(ball.wicketType)) {
        bowler.wickets += 1;
      }

      fallOfWickets.push({
        wicketNumber: wickets,
        score: runs,
        overs: formatOvers(legalBalls),
        batter: ball.batter,
        bowler: ball.bowler,
        wicketType: ball.wicketType,
        seq: ball.seq,
      });
    }
  }

  const maidensByBowler = new Map<string, number>();
  for (const stat of bowlerOverStats.values()) {
    if (stat.legalBalls === 6 && stat.runsConceded === 0) {
      maidensByBowler.set(
        stat.bowler,
        (maidensByBowler.get(stat.bowler) ?? 0) + 1
      );
    }
  }

  const overs = formatOvers(legalBalls);
  const runRate =
    legalBalls === 0 ? 0 : Number(((runs * 6) / legalBalls).toFixed(2));

  const battingCard: BattingCardRow[] = Array.from(batterMap.values()).map(
    (b) => ({
      ...b,
      strikeRate:
        b.ballsFaced === 0
          ? 0
          : Number(((b.runs * 100) / b.ballsFaced).toFixed(2)),
    })
  );

  const bowlingCard: BowlingCardRow[] = Array.from(bowlerMap.values()).map(
    (bw) => ({
      name: bw.name,
      legalBalls: bw.legalBalls,
      overs: formatOvers(bw.legalBalls),
      maidens: maidensByBowler.get(bw.name) ?? 0,
      runsConceded: bw.runsConceded,
      wickets: bw.wickets,
      economy:
        bw.legalBalls === 0
          ? 0
          : Number(((bw.runsConceded * 6) / bw.legalBalls).toFixed(2)),
    })
  );

  return {
    runs,
    wickets,
    overs,
    legalBalls,
    runRate,
    lastTenBalls: ordered.slice(-10),
    battingCard,
    bowlingCard,
    fallOfWickets,
    extras,
  };
}
