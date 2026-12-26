import { Router } from "express";
import { pool } from "../db/pool.js";
import { cache } from "../services/cache/redisCache.js";
import {
  makePositiveIntQuerySchema,
  matchIdSchema,
  sinceQuerySchema,
} from "../validators/common.js";
import { mapDbBallRow } from "../utils/ballMapper.js";

const router = Router();

const limitSchema = makePositiveIntQuerySchema(100, 1, 500);

router.get(
  "/",
  async (req, res) => {
    const matches = await cache.getOrSet(
      "matches:all:v2",
      async () => {
        const result = await pool.query(
          `SELECT id, title, team_a, team_b, status, source,
                  match_type, status_text, venue, date_time_gmt,
                  score, match_started, match_ended,
                  current_innings, current_seq, updated_at
           FROM matches
           WHERE id = 'demo'
              OR (
                source = 'live_api'
                AND LOWER(TRIM(team_a)) NOT IN ('tbc', 'tbd', '')
                AND LOWER(TRIM(team_b)) NOT IN ('tbc', 'tbd', '')
                AND NOT (
                  date_time_gmt IS NOT NULL
                  AND date_time_gmt < NOW()
                  AND (
                    score IS NULL
                    OR jsonb_typeof(score) <> 'array'
                    OR jsonb_array_length(score) = 0
                  )
                )
                AND (
                  (status = 'live' AND match_started = TRUE)
                  OR (
                    status = 'upcoming'
                    AND (date_time_gmt IS NULL OR date_time_gmt > NOW())
                  )
                  OR status = 'completed'
                )
              )
           ORDER BY
             CASE
               WHEN id = 'demo' THEN 0
               WHEN status = 'live' AND source = 'live_api' AND match_started = TRUE
                    AND jsonb_typeof(score) = 'array' AND jsonb_array_length(score) > 0 THEN 1
               WHEN status = 'live' AND source = 'live_api' AND match_started = TRUE THEN 2
               WHEN status = 'upcoming' AND source = 'live_api' THEN 3
               ELSE 4
             END ASC,
             CASE WHEN status = 'upcoming' THEN date_time_gmt END ASC NULLS LAST,
             updated_at DESC`
        );
        return result.rows;
      },
      10
    );
    res.status(200).json({ matches });
  }
);

router.get(
  "/:id/balls",
  async (req, res) => {
    const matchIdParsed = matchIdSchema.safeParse(req.params.id);
    if (!matchIdParsed.success) {
      return res.status(400).json({ error: "Invalid match id" });
    }
    const matchId = matchIdParsed.data;

    const parsed = sinceQuerySchema.safeParse(req.query.since);
    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid since parameter" });
    }
    const since = parsed.data;

    const limitParsed = limitSchema.safeParse(req.query.limit);
    if (!limitParsed.success) {
      return res.status(400).json({ error: "Invalid limit parameter" });
    }
    const limit = limitParsed.data;

    const matchResult = await pool.query(
      "SELECT id FROM matches WHERE id = $1",
      [matchId]
    );
    if (matchResult.rows.length === 0) {
      return res.status(404).json({ error: "Match not found" });
    }

    // Only cache when since=0 and limit not provided (default full fetch)
    const isDefaultLimit = req.query.limit === undefined;
    const cacheKey = `balls:${matchId}:since0:v2`;
    if (since === 0 && isDefaultLimit) {
      const balls = await cache.getOrSet(
        cacheKey,
        async () => {
          const result = await pool.query(
            `SELECT id, match_id, seq, innings, over, ball_in_over, batter, bowler,
                    runs_batter, runs_extra, extra_type, is_legal, is_wicket,
                    wicket_type, commentary, created_at
             FROM balls WHERE match_id = $1 AND seq > $2
             ORDER BY seq ASC
             LIMIT $3`,
            [matchId, since, limit]
          );
          return result.rows.map((r) => mapDbBallRow(r as Record<string, unknown>));
        },
        2
      );
      res.status(200).json({ balls });
      return;
    }

    // Pagination query
    const result = await pool.query(
      `SELECT id, match_id, seq, innings, over, ball_in_over, batter, bowler,
              runs_batter, runs_extra, extra_type, is_legal, is_wicket,
              wicket_type, commentary, created_at
       FROM balls WHERE match_id = $1 AND seq > $2
       ORDER BY seq ASC
       LIMIT $3`,
      [matchId, since, limit + 1]
    );

    const hasMore = result.rows.length > limit;
    const sliced = hasMore ? result.rows.slice(0, limit) : result.rows;
    const balls = sliced.map((r) => mapDbBallRow(r as Record<string, unknown>));
    const nextCursor = hasMore ? balls[balls.length - 1]?.seq : null;

    res.status(200).json({ balls, nextCursor, hasMore });
  }
);

export default router;
