import * as webpush from "web-push";
import { env } from "../config/env.js";
import { pool } from "../db/pool.js";
import { logger } from "../utils/logger.js";

export interface PushSubscriptionRow {
  matchId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface SubscribePayload {
  matchId: string;
  subscription: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  };
}

export async function subscribe(
  matchId: string,
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } }
): Promise<void> {
  await pool.query(
    `INSERT INTO push_subscriptions (user_id, match_id, endpoint, p256dh, auth)
     VALUES (NULL, $1, $2, $3, $4)
     ON CONFLICT (endpoint) DO UPDATE SET
       match_id = EXCLUDED.match_id,
       p256dh = EXCLUDED.p256dh,
       auth = EXCLUDED.auth`,
    [matchId, subscription.endpoint, subscription.keys.p256dh, subscription.keys.auth]
  );
}

export async function unsubscribe(endpoint: string): Promise<boolean> {
  const result = await pool.query("DELETE FROM push_subscriptions WHERE endpoint = $1", [endpoint]);
  return (result.rowCount ?? 0) > 0;
}

export function getVapidPublicKey(): string | null {
  return env.VAPID_PUBLIC_KEY ?? null;
}

function getPushSender(): ReturnType<typeof webpush.setVapidDetails> | null {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return null;
  try {
    return webpush.setVapidDetails(
      env.VAPID_PUBLIC_KEY,
      env.VAPID_PRIVATE_KEY,
      env.VAPID_SUBJECT
    );
  } catch {
    return null;
  }
}

const PUSH_TIMEOUT_MS = 5000;

async function withPushTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  const controller = new AbortController();
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      controller.abort();
      reject(new Error("Web Push request timed out"));
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export async function sendWicketPush(
  matchId: string,
  ball: {
    batter: string;
    bowler: string;
    isWicket: boolean;
    runsBatter: number;
    runsExtra: number;
    scorecard: unknown;
  }
): Promise<void> {
  if (!ball.isWicket) return;
  const scoreboard = (ball.scorecard ?? null) as { runs: number; wickets: number } | null;

  const payload = JSON.stringify({
    title: "WICKET!",
    body: `${ball.batter} out off ${ball.bowler} (${scoreboard?.runs ?? 0}/${scoreboard?.wickets ?? 0})`,
    url: `/matches/${matchId}`,
  });

  if (!getPushSender()) return;

  const subscriptions = (await pool.query(
    "SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE match_id = $1",
    [matchId]
  )).rows as Array<{ endpoint: string; p256dh: string; auth: string }>;

  const staleEndpoints: string[] = [];

  await Promise.all(
    subscriptions.map(async (sub) => {
      const subscription = { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } };
      try {
        await withPushTimeout(
          webpush.sendNotification(subscription as never, payload, {
            timeout: PUSH_TIMEOUT_MS,
          }),
          PUSH_TIMEOUT_MS
        );
      } catch (err: unknown) {
        const status = (err as { statusCode?: number } | null)?.statusCode;
        if (status === 404 || status === 410) {
          staleEndpoints.push(sub.endpoint);
        }
      }
    })
  );

  if (staleEndpoints.length > 0) {
    await pool.query(
      "DELETE FROM push_subscriptions WHERE endpoint = ANY($1::text[])",
      [staleEndpoints]
    );
  }

  logger.info(
    { event: "push_sent", matchId, sentCount: subscriptions.length - staleEndpoints.length, prunedCount: staleEndpoints.length },
    "Wicket push notifications processed"
  );
}
