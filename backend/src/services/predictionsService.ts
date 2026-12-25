import { Pool, PoolClient } from "pg";
import { pool } from "../db/pool.js";

export type Bucket = "0-5" | "6-10" | "11+";

export function bucketFor(runs: number): Bucket {
  if (runs <= 5) return "0-5";
  if (runs <= 10) return "6-10";
  return "11+";
}

export function scorePrediction(bucket: Bucket, actualRuns: number): { points: number; isExact: boolean } {
  const actual = bucketFor(actualRuns);
  if (bucket === actual) {
    return { points: 10, isExact: true };
  }
  const order: Bucket[] = ["0-5", "6-10", "11+"];
  const distance = Math.abs(order.indexOf(bucket) - order.indexOf(actual));
  if (distance === 1) {
    return { points: 3, isExact: false };
  }
  return { points: 0, isExact: false };
}

export async function listLeaderboard(
  matchId: string,
  innings: number,
  client: PoolClient | Pool = pool
): Promise<Array<{ rank: number; userId: string; name: string; points: number; exactHits: number }>> {
  const result = await client.query(
    `SELECT u.id AS user_id, u.name AS name,
            COALESCE(SUM(p.points_awarded), 0) AS points,
            COALESCE(SUM(CASE WHEN p.is_exact THEN 1 ELSE 0 END), 0) AS exact_hits
     FROM users u
     LEFT JOIN predictions p
       ON p.user_id = u.id
      AND p.match_id = $1
      AND p.innings = $2
      AND p.points_awarded IS NOT NULL
     GROUP BY u.id, u.name
     ORDER BY points DESC, exact_hits DESC`,
    [matchId, innings]
  );

  return result.rows.map((row, i) => ({
    rank: i + 1,
    userId: row.user_id,
    name: row.name,
    points: Number(row.points),
    exactHits: Number(row.exact_hits),
  }));
}

export async function getMatchPrediction(
  matchId: string,
  userId: string,
  innings: number,
  over: number,
  client: PoolClient | Pool = pool
) {
  const result = await client.query(
    `SELECT bucket, points_awarded, is_exact, scored_at
     FROM predictions
     WHERE user_id = $1 AND match_id = $2 AND innings = $3 AND over = $4`,
    [userId, matchId, innings, over]
  );
  return result.rows[0] ?? null;
}

export async function countBallsInOver(
  matchId: string,
  innings: number,
  over: number,
  client: PoolClient | Pool = pool
): Promise<number> {
  const result = await client.query(
    `SELECT COUNT(*)::int AS n
     FROM balls
     WHERE match_id = $1 AND innings = $2 AND over = $3`,
    [matchId, innings, over]
  );
  return Number(result.rows[0].n);
}

export async function insertPrediction(
  client: PoolClient,
  userId: string,
  matchId: string,
  innings: number,
  over: number,
  bucket: Bucket
): Promise<void> {
  await client.query(
    `INSERT INTO predictions (user_id, match_id, innings, over, bucket)
     VALUES ($1,$2,$3,$4,$5)`,
    [userId, matchId, innings, over, bucket]
  );
}
