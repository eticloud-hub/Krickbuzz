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

const SLIDING_WINDOW_LUA = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local windowMs = tonumber(ARGV[2])
local max = tonumber(ARGV[3])
local member = ARGV[4]

redis.call('ZREMRANGEBYSCORE', key, 0, now - windowMs)
local count = redis.call('ZCARD', key)
if count >= max then
  local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
  local retryAfter = windowMs
  if #oldest >= 2 then
    retryAfter = math.max(0, windowMs - (now - tonumber(oldest[2])))
  end
  return {0, retryAfter}
end

redis.call('ZADD', key, now, member)
redis.call('PEXPIRE', key, windowMs + 1000)
return {1, 0}
`;

async function redisIsAllowed(
  key: string,
  windowMs: number,
  max: number,
  counter: { value: number }
): Promise<RateLimitResult | null> {
  if (!redisEnabled || !redis) return null;
  try {
    const now = Date.now();
    const member = `${now}:${counter.value++}:${Math.random().toString(36).slice(2, 7)}`;
    const res = (await redis.eval(
      SLIDING_WINDOW_LUA,
      1,
      key,
      String(now),
      String(windowMs),
      String(max),
      member
    )) as [number, number];
    return { allowed: Number(res[0]) === 1, retryAfterMs: Number(res[1]) || 0 };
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

