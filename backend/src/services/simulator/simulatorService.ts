import { pool } from "../../db/pool.js";
import { recordBall } from "../matchService.js";

const TOTAL_OVERS = 20;
const MAX_WICKETS = 10;

type ExtraType = "none" | "wide" | "no_ball" | "bye" | "leg_bye";

const EXTRA_TYPE_WEIGHTS: Record<ExtraType, number> = {
  none: 0.52,
  wide: 0.08,
  no_ball: 0.08,
  bye: 0.08,
  leg_bye: 0.08,
};

const RUN_DISTRIBUTION: Record<ExtraType, number[]> = {
  none: [0.38, 0.26, 0.18, 0.1, 0.08],
  wide: [1, 0, 0, 0, 0],
  no_ball: [0.4, 0.3, 0.2, 0.1, 0],
  bye: [0.7, 0.2, 0.1, 0, 0],
  leg_bye: [0.7, 0.2, 0.1, 0, 0],
};

function weightedPick(weights: Record<string, number>): string {
  const entries = Object.entries(weights);
  const total = entries.reduce((acc, [, w]) => acc + w, 0);
  let r = Math.random() * total;
  for (const [key, weight] of entries) {
    r -= weight;
    if (r <= 0) return key;
  }
  return entries[0]?.[0] ?? "none";
}

function pickFromDistribution(distribution: number[]): number {
  const total = distribution.reduce((acc, d) => acc + d, 0);
  let r = Math.random() * total;
  for (let i = 0; i < distribution.length; i++) {
    r -= distribution[i] ?? 0;
    if (r <= 0) return i;
  }
  return Math.max(0, distribution.length - 1);
}

export interface SimulatorBall {
  seq: number;
  innings: number;
  over: number;
  ballInOver: number;
  batter: string;
  bowler: string;
  runsBatter: number;
  runsExtra: number;
  extraType: ExtraType;
  isLegal: boolean;
  isWicket: boolean;
  wicketType: string | null;
  commentary: string;
}

export async function simulateNextBall(matchId: string): Promise<SimulatorBall> {
  const matchResult = await pool.query(
    "SELECT id, team_a, team_b, current_innings, status FROM matches WHERE id = $1",
    [matchId]
  );
  if (matchResult.rows.length === 0) {
    const err = new Error("Match not found") as Error & { statusCode?: number };
    err.statusCode = 404;
    throw err;
  }
  const match = matchResult.rows[0] as {
    current_innings: number;
    team_a: string;
    team_b: string;
  };

  const innings = match.current_innings as 1 | 2;
  const teamA: string = match.team_a;
  const teamB: string = match.team_b;

  const batters = [
    `${teamA} Batsman A`,
    `${teamA} Batsman B`,
    `${teamB} Batsman A`,
    `${teamB} Batsman B`,
    `${teamA} All-rounder`,
  ];
  const bowlers = [
    `${teamB} Bowler A`,
    `${teamB} Bowler B`,
    `${teamA} Bowler A`,
    `${teamB} All-rounder`,
  ];

  const extraType = weightedPick(EXTRA_TYPE_WEIGHTS) as ExtraType;
  const isLegal = extraType === "none";
  const distribution = RUN_DISTRIBUTION[extraType] ?? [0];
  const runsBatter = isLegal ? pickFromDistribution(distribution) : 0;
  const runsExtra = extraType === "none" ? 0 : 1;

  const wicketChance = 0.07;
  const isWicket = Math.random() < wicketChance;
  const wicketType = isWicket ? "caught" : null;

  const batter = batters[0] ?? "Batsman";
  const bowler = bowlers[0] ?? "Bowler";
  const commentary = isWicket
    ? `${batter} is out (${wicketType})`
    : `${batter} scores ${runsBatter}${extraType === "none" ? "" : ` (${extraType} ${runsExtra})`}`;

  const ball = await recordBall(matchId, {
    innings,
    batter,
    bowler,
    runsBatter,
    runsExtra,
    extraType,
    isWicket,
    wicketType,
    commentary,
  });

  return {
    seq: ball.seq,
    innings: ball.innings,
    over: ball.over,
    ballInOver: ball.ballInOver,
    batter,
    bowler,
    runsBatter,
    runsExtra,
    extraType,
    isLegal,
    isWicket,
    wicketType,
    commentary,
  };
}

export { TOTAL_OVERS, MAX_WICKETS };
