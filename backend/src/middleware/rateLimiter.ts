import { NextFunction, Request, Response } from "express";
import { Redis } from "ioredis";
import { env } from "../config/env.js";

interface RateLimiterOptions {
  windowMs: number;
  max: number;
  keyGenerator?: (req: Request) => string;
  message?: string;
}

interface RateLimitResult {
  allowed: boolean;
  retryAfterMs: number;
}

let redis: Redis | null = null;
let redisEnabled = false;

function initRedis(): void {
  if (!env.REDIS_URL || redis) return;
  try {
    redis = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      lazyConnect: true,
      retryStrategy: (times) => (times > 3 ? null : Math.min(times * 100, 2000)),
    });
    redis.on("error", () => {
      redisEnabled = false;
    });
    redis.on("connect", () => {
      redisEnabled = true;
    });
    redisEnabled = true;
  } catch {
    redis = null;
    redisEnabled = false;
  }
}

initRedis();

async function redisIsAllowed(
  key: string,
  windowMs: number,
  max: number,
  counter: { value: number }
): Promise<RateLimitResult | null> {
  if (!redisEnabled || !redis) return null;
  try {
    const now = Date.now();
    const windowStart = now - windowMs;
    await redis.zremrangebyscore(key, 0, windowStart);
    const count = await redis.zcard(key);
    if (count >= max) {
      const oldest = await redis.zrange(key, 0, 0, "WITHSCORES");
      const retryAfterMs =
        oldest.length >= 2
          ? Math.max(0, windowMs - (now - Number(oldest[1])))
          : windowMs;
      return { allowed: false, retryAfterMs };
    }
    await redis.zadd(key, now.toString(), `${now}:${counter.value++}`);
    await redis.expire(key, Math.ceil(windowMs / 1000) + 1);
    return { allowed: true, retryAfterMs: 0 };
  } catch {
    redisEnabled = false;
    return null;
  }
}

function memoryIsAllowed(
  buckets: Map<string, number[]>,
  key: string,
  windowMs: number,
  max: number
): RateLimitResult {
  const now = Date.now();
  const list = (buckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
  if (list.length >= max) {
    const oldest = list[0]!;
    return {
      allowed: false,
      retryAfterMs: Math.max(0, windowMs - (now - oldest)),
    };
  }
  list.push(now);
  buckets.set(key, list);
  return { allowed: true, retryAfterMs: 0 };
}

export function createRateLimiter(options: RateLimiterOptions) {
  const {
    windowMs,
    max,
    keyGenerator = (req) => req.ip ?? "anon",
    message = "Rate limit exceeded",
  } = options;

  const buckets = new Map<string, number[]>();
  const counter = { value: 0 };

  return async function rateLimit(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    const key = keyGenerator(req);
    const result =
      (await redisIsAllowed(key, windowMs, max, counter)) ??
      memoryIsAllowed(buckets, key, windowMs, max);

    if (!result.allowed) {
      res.status(429).json({ error: message, retryAfterMs: result.retryAfterMs });
      return;
    }
    next();
  };
}

