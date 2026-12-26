import * as webpush from "web-push";
import { env } from "../config/env.js";
import { pool } from "../db/pool.js";
import { logger } from "../utils/logger.js";

export interface PushSubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}

export async function subscribe(
  matchId: string,
  subscription: PushSubscriptionInput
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
  const key = env.VAPID_PUBLIC_KEY?.trim();
  return key ? key : null;
}

function configureVapid(): boolean {
  const publicKey = env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = env.VAPID_PRIVATE_KEY?.trim();
  if (!publicKey || !privateKey) return false;
  try {
    // web-push signature: setVapidDetails(subject, publicKey, privateKey)
    webpush.setVapidDetails(env.VAPID_SUBJECT, publicKey, privateKey);
    return true;
  } catch (err) {
    logger.error({ event: "push_error", err }, "Failed to configure VAPID details");
    return false;
  }
}

const PUSH_TIMEOUT_MS = 5000;

async function withPushTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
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

async function deliverPayloadToSubscriptions(
  matchId: string,
  subscriptions: PushSubscriptionInput[],
  payload: string
): Promise<{ sentCount: number; failedCount: number; prunedCount: number }> {
  const staleEndpoints: string[] = [];
  let sentCount = 0;
  let failedCount = 0;

  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await withPushTimeout(
          webpush.sendNotification(sub as never, payload, {
            timeout: PUSH_TIMEOUT_MS,
          }),
          PUSH_TIMEOUT_MS
        );
        sentCount += 1;
      } catch (err: unknown) {
        failedCount += 1;
        const statusCode = (err as { statusCode?: number } | null)?.statusCode;
        logger.warn(
          {
            event: "push_error",
            matchId,
            statusCode: statusCode ?? null,
            errorMessage: err instanceof Error ? err.message : String(err),
          },
          "Failed to send Web Push notification"
        );
        if (statusCode === 404 || statusCode === 410) {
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
    { event: "push_sent", matchId, sentCount, failedCount, prunedCount: staleEndpoints.length },
    "Web Push delivery processed"
  );

  return { sentCount, failedCount, prunedCount: staleEndpoints.length };
}

export async function sendTestPush(options: {
  matchId: string;
  endpoint?: string;
}): Promise<{ sentCount: number; failedCount: number; prunedCount: number }> {
  if (!configureVapid()) {
    const err = new Error("Web Push VAPID keys not configured") as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }

  const rows = options.endpoint
    ? ((await pool.query(
        "SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE endpoint = $1",
        [options.endpoint]
      )).rows as Array<{ endpoint: string; p256dh: string; auth: string }>)
    : ((await pool.query(
        "SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE match_id = $1",
        [options.matchId]
      )).rows as Array<{ endpoint: string; p256dh: string; auth: string }>);

  if (rows.length === 0) {
    const err = new Error("No matching push subscription found") as Error & { statusCode?: number };
    err.statusCode = 404;
    throw err;
  }

  const subscriptions: PushSubscriptionInput[] = rows.map((r) => ({
    endpoint: r.endpoint,
    keys: { p256dh: r.p256dh, auth: r.auth },
  }));

  const payload = JSON.stringify({
    title: "WICKET! Test Alert",
    body: "Push notifications are working on Krickbuzz Live.",
    url: `/matches/${options.matchId}`,
  });

  return deliverPayloadToSubscriptions(options.matchId, subscriptions, payload);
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
  if (!configureVapid()) {
    logger.warn({ event: "push_error", matchId, reason: "vapid_not_configured" }, "Skipping wicket push");
    return;
  }

  const scoreboard = (ball.scorecard ?? null) as { runs: number; wickets: number } | null;
  const payload = JSON.stringify({
    title: "WICKET!",
    body: `${ball.batter} out off ${ball.bowler} (${scoreboard?.runs ?? 0}/${scoreboard?.wickets ?? 0})`,
    url: `/matches/${matchId}`,
  });

  const rows = (await pool.query(
    "SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE match_id = $1",
    [matchId]
  )).rows as Array<{ endpoint: string; p256dh: string; auth: string }>;

  if (rows.length === 0) return;

  const subscriptions: PushSubscriptionInput[] = rows.map((sub) => ({
    endpoint: sub.endpoint,
    keys: { p256dh: sub.p256dh, auth: sub.auth },
  }));

  await deliverPayloadToSubscriptions(matchId, subscriptions, payload);
}
