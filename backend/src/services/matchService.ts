import { PoolClient } from "pg";
import { pool } from "../db/pool.js";
import { wsHub } from "./ws/wsHub.js";
import type { WsEvent } from "./ws/wsHub.js";
import { computeScoreboard } from "./scoreboard.js";
import { listLeaderboard, scorePrediction } from "./predictionsService.js";
import { cache } from "./cache/redisCache.js";
import { logger } from "../utils/logger.js";
import { withSpan } from "../config/telemetry.js";
import { recordBallFanout } from "../middleware/latencyMetrics.js";

export interface RecordBallInput {
  innings: 1 | 2;
  batter: string;
  bowler: string;
  runsBatter: number;
  runsExtra: number;
  extraType: "none" | "wide" | "no_ball" | "bye" | "leg_bye";
  isWicket: boolean;
  wicketType: string | null;
  commentary: string | null;
}

export interface BallCommitted {
  seq: number;
  innings: number;
  over: number;
  ballInOver: number;
  isLegal: boolean;
  batter: string;
  bowler: string;
  runsBatter: number;
  runsExtra: number;
  extraType: string;
  isWicket: boolean;
  wicketType: string | null;
  scoreboard: ReturnType<typeof computeScoreboard>;
}

export type OnBallCommitted = (matchId: string, ball: BallCommitted) => void;
export type OnInningsEnded = (matchId: string, innings: number) => void;

export function setOnBallCommitted(handler: OnBallCommitted | null): void {
  onBallCommitted = handler;
}

export function setOnInningsEnded(handler: OnInningsEnded | null): void {
  onInningsEnded = handler;
}

let onBallCommitted: OnBallCommitted | null = null;
let onInningsEnded: OnInningsEnded | null = null;
const endedInningsSent = new Set<string>();

export function clearEndedInnings(matchId: string): void {
  const prefix = `${matchId}:`;
  for (const key of endedInningsSent) {
    if (key.startsWith(prefix)) {
      endedInningsSent.delete(key);
    }
  }
}

async function fetchInningsBalls(matchId: string, innings: number, client: PoolClient | typeof pool = pool) {
  const result = await client.query(
    `SELECT runs_batter, runs_extra, is_legal, is_wicket
     FROM balls
     WHERE match_id = $1 AND innings = $2
     ORDER BY seq ASC`,
    [matchId, innings]
  );
  return result.rows as Array<{
    runs_batter: number;
    runs_extra: number;
    is_legal: boolean;
    is_wicket: boolean;
  }>;
}

async function computeInningsScoreboard(matchId: string, innings: number, client: PoolClient | typeof pool = pool) {
  const rows = await fetchInningsBalls(matchId, innings, client);
  const balls = rows.map((r) => ({
    runs_batter: Number(r.runs_batter),
    runs_extra: Number(r.runs_extra),
    extra_type: "",
    is_legal: r.is_legal,
    is_wicket: r.is_wicket,
  }));
  return computeScoreboard(balls);
}

function legalCount(balls: Array<{ is_legal: boolean }>): number {
  return balls.filter((b) => b.is_legal).length;
}

function runsInOver(balls: Array<{ runs_batter: number; runs_extra: number; is_legal: boolean }>, over: number): number {
  // balls are 1-indexed by over; compute which legal-ball indices belong to `over`
  let legalSoFar = 0;
  let runs = 0;
  let inOver = false;
  let overDone = false;
  for (const b of balls) {
    if (b.is_legal) {
      legalSoFar += 1;
    }
    const ballOver = Math.floor((legalSoFar - 1) / 6) + 1;
    if (ballOver === over) {
      inOver = true;
      runs += Number(b.runs_batter) + Number(b.runs_extra);
    } else if (inOver) {
      overDone = true;
      break;
    }
  }
  return runs;
}

export async function recordBall(matchId: string, input: RecordBallInput): Promise<BallCommitted> {
  return withSpan(
    "recordBall",
    {
      "match.id": matchId,
      "match.innings": input.innings,
      "ball.is_wicket": input.isWicket,
    },
    async (span) => {
  const client: PoolClient = await pool.connect();
  const onClientError = (err: Error) => {
    logger.warn({ event: "pg_client_error", matchId, err }, "Checked-out PG client error");
  };
  client.on("error", onClientError);
  try {
    await client.query("BEGIN");
    // Lock the match row to serialize ball recording.
    const matchResult = await client.query(
      "SELECT current_seq, current_innings FROM matches WHERE id = $1 FOR UPDATE",
      [matchId]
    );
    if (matchResult.rows.length === 0) {
      const err = new Error("Match not found") as Error & { statusCode?: number };
      err.statusCode = 404;
      throw err;
    }

    const currentSeq = Number(matchResult.rows[0].current_seq);
    const newSeq = currentSeq + 1;

    // Count legal balls already bowled in this innings to compute over/ball.
    const priorRows = await client.query(
      "SELECT is_legal FROM balls WHERE match_id = $1 AND innings = $2 ORDER BY seq ASC",
      [matchId, input.innings]
    );
    const priorBalls = priorRows.rows.map((r: { is_legal: boolean }) => ({ is_legal: r.is_legal }));
    const legalBefore = legalCount(priorBalls);

    const isLegal =
      input.extraType !== "wide" && input.extraType !== "no_ball";
    const newLegalCount = legalBefore + (isLegal ? 1 : 0);

    const over = Math.floor(legalBefore / 6) + 1;
    const ballInOver = (legalBefore % 6) + 1;

    const insertResult = await client.query(
      `INSERT INTO balls
        (match_id, seq, innings, over, ball_in_over, batter, bowler,
         runs_batter, runs_extra, extra_type, is_legal, is_wicket,
         wicket_type, commentary)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING id, created_at`,
      [
        matchId,
        newSeq,
        input.innings,
        over,
        ballInOver,
        input.batter,
        input.bowler,
        input.runsBatter,
        input.runsExtra,
        input.extraType,
        isLegal,
        input.isWicket,
        input.wicketType,
        input.commentary,
      ]
    );

    await client.query(
      "UPDATE matches SET current_seq = $1, updated_at = NOW() WHERE id = $2",
      [newSeq, matchId]
    );

    // Innings-end handling: switch innings or complete the match.
    const allInningsBalls = await fetchInningsBalls(matchId, input.innings, client);
    const inningsScoreboard = computeScoreboard(
      allInningsBalls.map((r) => ({
        runs_batter: Number(r.runs_batter),
        runs_extra: Number(r.runs_extra),
        extra_type: "",
        is_legal: r.is_legal,
        is_wicket: r.is_wicket,
      }))
    );
    const wickets = allInningsBalls.filter((r) => r.is_wicket).length;
    const oversBowled = Math.floor(inningsScoreboard.legalBalls / 6);

    if (input.innings === 1 && (oversBowled >= 20 || wickets >= 10)) {
      const key = `${matchId}:1`;
      if (!endedInningsSent.has(key)) {
        endedInningsSent.add(key);
        await client.query(
          "UPDATE matches SET current_innings = 2, updated_at = NOW() WHERE id = $1",
          [matchId]
        );
        onInningsEnded?.(matchId, 1);
      }
    } else if (input.innings === 2 && (oversBowled >= 20 || wickets >= 10)) {
      const key = `${matchId}:2`;
      if (!endedInningsSent.has(key)) {
        endedInningsSent.add(key);
        await client.query(
          "UPDATE matches SET status = 'completed', updated_at = NOW() WHERE id = $1",
          [matchId]
        );
        onInningsEnded?.(matchId, 2);
      }
    }

    // Score over predictions when the 6th legal ball of an over is bowled.
    if (isLegal && newLegalCount % 6 === 0) {
      await scoreOverPredictions(client, matchId, input.innings, over);
    }

    const scoreboard = await computeInningsScoreboard(matchId, input.innings, client);

    const runsBatter = Number.isFinite(Number(input.runsBatter)) ? Number(input.runsBatter) : 0;
    const runsExtra = Number.isFinite(Number(input.runsExtra)) ? Number(input.runsExtra) : 0;
    const ball: BallCommitted = {
      seq: Number(newSeq),
      innings: Number(input.innings),
      over: Number(over),
      ballInOver: Number(ballInOver),
      isLegal: Boolean(isLegal),
      batter: input.batter,
      bowler: input.bowler,
      runsBatter,
      runsExtra,
      extraType: input.extraType,
      isWicket: Boolean(input.isWicket),
      wicketType: input.wicketType,
      scoreboard,
    };

    onBallCommitted?.(matchId, ball);

    // Publish ball event to websocket subscribers.
    const createdAtRaw = insertResult.rows[0].created_at;
    const wsEvent: WsEvent = {
      type: "ball",
      replayed: false,
      matchId,
      seq: Number(newSeq),
      innings: Number(input.innings),
      over: Number(over),
      ballInOver: Number(ballInOver),
      batter: input.batter,
      bowler: input.bowler,
      runsBatter,
      runsExtra,
      extraType: input.extraType,
      isLegal: Boolean(isLegal),
      isWicket: Boolean(input.isWicket),
      wicketType: input.wicketType,
      commentary: input.commentary,
      scoreboard,
      createdAt:
        createdAtRaw instanceof Date
          ? createdAtRaw.toISOString()
          : String(createdAtRaw ?? new Date().toISOString()),
    };
    const fanoutStartNs = process.hrtime.bigint();
    wsHub.publish(wsEvent);
    const ballFanoutMs = Number(process.hrtime.bigint() - fanoutStartNs) / 1e6;
    recordBallFanout(ballFanoutMs);
    logger.info(
      {
        event: "ball_emit",
        matchId,
        seq: newSeq,
        innings: input.innings,
        over,
        isWicket: input.isWicket,
        ball_fanout_ms: Number(ballFanoutMs.toFixed(2)),
      },
      "Ball event emitted"
    );

    // Invalidate caches on new ball
    void cache.invalidate(`balls:${matchId}:since0:v2`);
    void cache.invalidate(`balls:${matchId}:since0`);
    void cache.invalidate("matches:all:v2");
    void cache.invalidate("matches:all");

    await client.query("COMMIT");
    span.setAttribute("ball.seq", ball.seq);
    return ball;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.removeListener("error", onClientError);
    client.release();
  }
    }
  );
}

async function scoreOverPredictions(
  client: PoolClient,
  matchId: string,
  innings: number,
  over: number
): Promise<void> {
  return withSpan(
    "scoreOverPredictions",
    { "match.id": matchId, "match.innings": innings, "match.over": over },
    async (span) => {
  const overBalls = await fetchInningsBalls(matchId, innings);
  const totalRuns = runsInOver(overBalls, over);

  // Score all predictions for this match/innings/over.
  const predResult = await client.query(
    `SELECT id, bucket FROM predictions
     WHERE match_id = $1 AND innings = $2 AND over = $3`,
    [matchId, innings, over]
  );

  if (predResult.rows.length > 0) {
    span.setAttribute("predictions.scored_count", predResult.rows.length);
    // Compute scored rows and bulk-update in one statement.
    const values: string[] = [];
    const params: unknown[] = [];
    let idx = 1;
    for (const row of predResult.rows) {
      const { points, isExact } = scorePrediction(row.bucket, totalRuns);
      values.push(`($${idx}::uuid, $${idx + 1}::int, $${idx + 2}::boolean)`);
      params.push(row.id, points, isExact);
      idx += 3;
    }
    const updateSql = `UPDATE predictions
       SET points_awarded = v.points, is_exact = v.is_exact, scored_at = NOW()
       FROM (VALUES ${values.join(", ")}) AS v(id, points, is_exact)
       WHERE predictions.id = v.id`;
    await client.query(updateSql, params);
  }

  const leaderboard = await listLeaderboard(matchId, innings, client);

  const leaderboardEvent: WsEvent = {
    type: "leaderboard_update",
    matchId,
    innings,
    scoredOver: over,
    leaderboard,
  };
  wsHub.publish(leaderboardEvent);

  // Invalidate leaderboard cache when over completes
  void cache.invalidate(`leaderboard:${matchId}:${innings}`);
    }
  );
}
