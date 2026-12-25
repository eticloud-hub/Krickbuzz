import { Router } from "express";
import { pool } from "../db/pool.js";
import { cache } from "../services/cache/redisCache.js";
import {
  makePositiveIntQuerySchema,
  matchIdSchema,
  sinceQuerySchema,
} from "../validators/common.js";

const router = Router();

const limitSchema = makePositiveIntQuerySchema(100, 1, 500);

router.get(
  "/",
  async (req, res) => {
    const matches = await cache.getOrSet(
      "matches:all",
      async () => {
        const result = await pool.query(
          "SELECT id, title, team_a, team_b, status, current_innings, current_seq, updated_at FROM matches ORDER BY updated_at DESC"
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
    const cacheKey = `balls:${matchId}:since0`;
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
          return result.rows;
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
    const balls = hasMore ? result.rows.slice(0, limit) : result.rows;
    const nextCursor = hasMore ? balls[balls.length - 1]?.seq : null;

    res.status(200).json({ balls, nextCursor, hasMore });
  }
);

export default router;
