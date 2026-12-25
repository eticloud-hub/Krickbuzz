import type { NextFunction, Request, Response } from "express";
import { logger } from "../utils/logger.js";

const MAX_SAMPLES = 1000;
const P95_ALERT_THRESHOLD_MS = 1000;
const FANOUT_ALERT_THRESHOLD_MS = 1000;
const ALERT_COOLDOWN_MS = 30_000;

class RingBuffer {
  private readonly buffer: Float64Array;
  private readonly capacity: number;
  private head = 0;
  private size = 0;

  constructor(capacity = MAX_SAMPLES) {
    this.capacity = capacity;
    this.buffer = new Float64Array(capacity);
  }

  push(value: number): void {
    this.buffer[this.head] = value;
    this.head = (this.head + 1) % this.capacity;
    if (this.size < this.capacity) {
      this.size += 1;
    }
  }

  get count(): number {
    return this.size;
  }

  percentiles(): { p50Ms: number; p95Ms: number; p99Ms: number } {
    if (this.size === 0) {
      return { p50Ms: 0, p95Ms: 0, p99Ms: 0 };
    }
    const sorted = Array.from(this.buffer.subarray(0, this.size)).sort(
      (a, b) => a - b
    );
    const pick = (p: number) => {
      const idx = Math.min(
        sorted.length - 1,
        Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)
      );
      return Number(sorted[idx]!.toFixed(2));
    };
    return {
      p50Ms: pick(50),
      p95Ms: pick(95),
      p99Ms: pick(99),
    };
  }
}

interface RouteBucket {
  samples: RingBuffer;
  totalCount: number;
  errorCount: number;
  lastAlertAt: number;
}

const routeBuckets = new Map<string, RouteBucket>();
const wsFanoutBuffer = new RingBuffer(MAX_SAMPLES);
let lastFanoutAlertAt = 0;

function getOrCreateBucket(route: string): RouteBucket {
  let bucket = routeBuckets.get(route);
  if (!bucket) {
    bucket = {
      samples: new RingBuffer(MAX_SAMPLES),
      totalCount: 0,
      errorCount: 0,
      lastAlertAt: 0,
    };
    routeBuckets.set(route, bucket);
  }
  return bucket;
}

export function recordHttpSample(
  route: string,
  durationMs: number,
  statusCode: number
): void {
  const bucket = getOrCreateBucket(route);
  bucket.samples.push(Math.max(0, durationMs));
  bucket.totalCount += 1;
  if (statusCode >= 500) {
    bucket.errorCount += 1;
  }

  // Warn via pino when rolling p95 exceeds threshold (rate-limited to avoid log floods).
  const now = Date.now();
  if (
    bucket.samples.count >= 1 &&
    now - bucket.lastAlertAt >= ALERT_COOLDOWN_MS
  ) {
    const { p95Ms } = bucket.samples.percentiles();
    if (p95Ms > P95_ALERT_THRESHOLD_MS) {
      bucket.lastAlertAt = now;
      logger.warn(
        {
          event: "latency_alert",
          route,
          p95Ms,
          thresholdMs: P95_ALERT_THRESHOLD_MS,
          count: bucket.samples.count,
        },
        "Route p95 latency exceeded threshold"
      );
    }
  }
}

export function recordBallFanout(durationMs: number): void {
  const safeMs = Math.max(0, durationMs);
  wsFanoutBuffer.push(safeMs);

  const now = Date.now();
  if (
    safeMs > FANOUT_ALERT_THRESHOLD_MS &&
    now - lastFanoutAlertAt >= ALERT_COOLDOWN_MS
  ) {
    lastFanoutAlertAt = now;
    logger.warn(
      {
        event: "latency_alert",
        metric: "ball_fanout_ms",
        durationMs: Number(safeMs.toFixed(2)),
        thresholdMs: FANOUT_ALERT_THRESHOLD_MS,
      },
      "WebSocket ball fan-out latency exceeded threshold"
    );
  }
}

export function latencyMetricsMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const startNs = process.hrtime.bigint();

  res.once("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
    const matchedRoute = req.route?.path
      ? `${req.method} ${req.baseUrl}${String(req.route.path)}`
      : `${req.method} __unmatched__`;
    recordHttpSample(matchedRoute, durationMs, res.statusCode);
  });

  next();
}

export interface MetricsSnapshot {
  routes: Record<
    string,
    {
      count: number;
      p50Ms: number;
      p95Ms: number;
      p99Ms: number;
      errorRate: number;
    }
  >;
  wsFanout: {
    count: number;
    p50Ms: number;
    p95Ms: number;
  };
}

export function getMetricsSnapshot(): MetricsSnapshot {
  const routes: MetricsSnapshot["routes"] = {};

  for (const [route, bucket] of routeBuckets.entries()) {
    const { p50Ms, p95Ms, p99Ms } = bucket.samples.percentiles();
    const errorRate =
      bucket.totalCount === 0
        ? 0
        : Number((bucket.errorCount / bucket.totalCount).toFixed(4));
    routes[route] = {
      count: bucket.samples.count,
      p50Ms,
      p95Ms,
      p99Ms,
      errorRate,
    };
  }

  const wsPct = wsFanoutBuffer.percentiles();
  return {
    routes,
    wsFanout: {
      count: wsFanoutBuffer.count,
      p50Ms: wsPct.p50Ms,
      p95Ms: wsPct.p95Ms,
    },
  };
}

export function resetMetricsForTest(): void {
  routeBuckets.clear();
  lastFanoutAlertAt = 0;
}
