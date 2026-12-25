import { Router, Request, Response } from "express";
import { z } from "zod";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  sendWicketPush,
  getVapidPublicKey,
  subscribe,
  unsubscribe,
} from "../services/pushService.js";
import { matchIdSchema } from "../validators/common.js";

const router = Router();

const subscribeSchema = z.object({
  matchId: matchIdSchema,
  subscription: z.object({
    endpoint: z.string().url().max(2048),
    keys: z.object({
      p256dh: z.string().min(1).max(512),
      auth: z.string().min(1).max(512),
    }),
  }),
});

const unsubscribeSchema = z.object({
  endpoint: z.string().url().max(2048),
});

const wicketPushBodySchema = z.object({
  batter: z.string().min(1).max(120),
  bowler: z.string().min(1).max(120),
  isWicket: z.literal(true),
  runsBatter: z.number().int().min(0),
  runsExtra: z.number().int().min(0),
  scorecard: z.unknown().optional(),
});

router.get("/vapid-public-key", (_req: Request, res: Response) => {
  const key = getVapidPublicKey();
  if (!key) {
    res.status(503).json({ error: "Web Push not configured" });
    return;
  }
  res.status(200).json({ publicKey: key });
});

router.post("/subscribe", async (req: Request, res: Response) => {
  const parsed = subscribeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "matchId and subscription (endpoint, keys.p256dh, keys.auth) required",
    });
    return;
  }
  await subscribe(parsed.data.matchId, parsed.data.subscription);
  res.status(201).json({ subscribed: true });
});

router.delete("/unsubscribe", async (req: Request, res: Response) => {
  const parsed = unsubscribeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Valid endpoint URL required" });
    return;
  }
  const removed = await unsubscribe(parsed.data.endpoint);
  res.status(200).json({ removed });
});

router.post(
  "/matches/:id/wicket-push",
  requireAuth,
  requireRole("admin"),
  async (req: Request, res: Response) => {
    const matchIdParsed = matchIdSchema.safeParse(req.params.id);
    if (!matchIdParsed.success) {
      res.status(400).json({ error: "Invalid match id" });
      return;
    }
    const bodyParsed = wicketPushBodySchema.safeParse(req.body);
    if (!bodyParsed.success) {
      res.status(400).json({ error: "Invalid wicket push payload" });
      return;
    }
    await sendWicketPush(matchIdParsed.data, {
      ...bodyParsed.data,
      scorecard: bodyParsed.data.scorecard ?? null,
    });
    res.status(200).json({ subscribed: true });
  }
);

export default router;
