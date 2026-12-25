import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { countBallsInOver, listLeaderboard } from "../services/predictionsService.js";
import { cache } from "../services/cache/redisCache.js";

import {
  inningsQuerySchema,
  makePositiveIntQuerySchema,
  matchIdSchema,
} from "../validators/common.js";

const pageSchema = makePositiveIntQuerySchema(1, 1, 10000);
const limitSchema = makePositiveIntQuerySchema(50, 1, 100);

const router = Router();

const predictionSchema = z.object({
  innings: z.number().int().refine((v) => v === 1 || v === 2, { message: "innings must be 1 or 2" }),
  over: z.number().int().min(1),
  bucket: z.enum(["0-5", "6-10", "11+"]),
});

router.post(
  "/:id/predictions",
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const matchIdParsed = matchIdSchema.safeParse(req.params.id);
    if (!matchIdParsed.success) {
      res.status(400).json({ error: "Invalid match id" });
      return;
    }
    const matchId = matchIdParsed.data;
    const userId = req.user!.id;
    const parsed = predictionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid prediction payload" });
      return;
    }
    const { innings, over, bucket } = parsed.data;

    const matchResult = await pool.query("SELECT current_innings, status FROM matches WHERE id = $1", [matchId]);
    if (matchResult.rows.length === 0) {
      res.status(404).json({ error: "Match not found" });
      return;
    }
    const currentInnings = Number(matchResult.rows[0].current_innings);
    const status = matchResult.rows[0].status;
    if (status === "completed") {
      res.status(409).json({ error: "Match is completed" });
      return;
    }
    if (innings > currentInnings) {
      res.status(409).json({ error: "Predictions are not open for that innings" });
      return;
    }

    // Reject predictions for over that already has balls.
    const ballsInOver = await countBallsInOver(matchId, innings, over);
    if (ballsInOver > 0) {
      res.status(409).json({ error: "Predictions for this over are closed" });
      return;
    }

    try {
      const result = await pool.query(
        `INSERT INTO predictions (user_id, match_id, innings, over, bucket)
         VALUES ($1,$2,$3,$4,$5)
         RETURNING id, bucket`,
        [userId, matchId, innings, over, bucket]
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      const pgErr = err as { code?: string };
      if (pgErr.code === "23505") {
        res.status(409).json({ error: "Prediction already exists for this over" });
        return;
      }
      throw err;
    }
  })
);

router.get(
  "/:id/leaderboard",
  asyncHandler(async (req, res) => {
    const matchIdParsed = matchIdSchema.safeParse(req.params.id);
    if (!matchIdParsed.success) {
      res.status(400).json({ error: "Invalid match id" });
      return;
    }
    const matchId = matchIdParsed.data;

    const inningsParsed = inningsQuerySchema.safeParse(req.query.innings);
    if (!inningsParsed.success) {
      res.status(400).json({ error: "Invalid innings" });
      return;
    }
    const innings = inningsParsed.data;

    const pageParsed = pageSchema.safeParse(req.query.page);
    if (!pageParsed.success) {
      res.status(400).json({ error: "Invalid page parameter" });
      return;
    }
    const page = pageParsed.data;

    const limitParsed = limitSchema.safeParse(req.query.limit);
    if (!limitParsed.success) {
      res.status(400).json({ error: "Invalid limit parameter" });
      return;
    }
    const limit = limitParsed.data;

    const matchResult = await pool.query("SELECT id FROM matches WHERE id = $1", [matchId]);
    if (matchResult.rows.length === 0) {
      res.status(404).json({ error: "Match not found" });
      return;
    }

    const cacheKey = `leaderboard:${matchId}:${innings}`;
    const leaderboard = await cache.getOrSet(
      cacheKey,
      async () => listLeaderboard(matchId, innings),
      5
    );

    const start = (page - 1) * limit;
    const end = start + limit;
    const paginated = leaderboard.slice(start, end);
    const hasMore = end < leaderboard.length;

    res.status(200).json({ leaderboard: paginated, page, limit, hasMore });
  })
);

export default router;
