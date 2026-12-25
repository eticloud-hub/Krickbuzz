import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { createRateLimiter } from "../middleware/rateLimiter.js";
import { moderateChat, askTheMatch } from "../services/ai/aiService.js";
import { wsHub } from "../services/ws/wsHub.js";
import { matchIdSchema } from "../validators/common.js";
import { logger } from "../utils/logger.js";

const router = Router();

const chatSchema = z.object({ text: z.string().min(1).max(300) });
const askSchema = z.object({ question: z.string().min(1).max(300) });

const chatRateLimit = createRateLimiter({
  windowMs: 10_000,
  max: 5,
  keyGenerator: (req) =>
    (req as { user?: { id: string } }).user?.id ?? req.ip ?? "anon",
  message: "Too many chat messages",
});

const askRateLimit = createRateLimiter({
  windowMs: 60_000,
  max: 10,
  keyGenerator: (req) =>
    (req as { user?: { id: string } }).user?.id ?? req.ip ?? "anon",
  message: "Too many ask requests",
});

router.post(
  "/:id/chat",
  requireAuth,
  chatRateLimit,
  asyncHandler(async (req: AuthRequest, res) => {
    const matchIdParsed = matchIdSchema.safeParse(req.params.id);
    if (!matchIdParsed.success) {
      res.status(400).json({ error: "Invalid match id" });
      return;
    }
    const matchId = matchIdParsed.data;
    const userId = req.user!.id;
    const userName = req.user!.name;
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid chat payload" });
      return;
    }
    const text = parsed.data.text;

    const mod = await moderateChat(text);
    if (!mod.allowed) {
      logger.info(
        { event: "chat_blocked", matchId, reason: mod.reason },
        "Chat message blocked by moderation"
      );
      res.status(422).json({ error: "Message blocked" });
      return;
    }

    const result = await pool.query(
      "INSERT INTO chat_messages (match_id, user_id, text) VALUES ($1,$2,$3) RETURNING id, created_at",
      [matchId, userId, text]
    );
    const row = result.rows[0];

    wsHub.publish({
      type: "chat",
      matchId,
      id: row.id,
      user: { id: userId, name: userName },
      text,
      createdAt: row.created_at,
    } as never);

    res.status(201).json({
      message: { id: row.id, matchId, user: { id: userId, name: userName }, text, createdAt: row.created_at },
    });
  })
);

router.post(
  "/:id/ask",
  requireAuth,
  askRateLimit,
  asyncHandler(async (req: AuthRequest, res) => {
    const matchIdParsed = matchIdSchema.safeParse(req.params.id);
    if (!matchIdParsed.success) {
      res.status(400).json({ error: "Invalid match id" });
      return;
    }
    const matchId = matchIdParsed.data;
    const parsed = askSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid ask payload" });
      return;
    }
    const result = await askTheMatch(matchId, parsed.data.question);
    res.status(200).json(result);
  })
);

export default router;
