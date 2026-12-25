import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getMetricsSnapshot,
  recordBallFanout,
  recordHttpSample,
  resetMetricsForTest,
} from "../../src/middleware/latencyMetrics.js";
import { logger } from "../../src/utils/logger.js";

describe("latencyMetrics ring buffer", () => {
  beforeEach(() => {
    resetMetricsForTest();
  });

  it("computes p50, p95, p99, and errorRate and caps buffer at 1,000 samples", () => {
    for (let i = 1; i <= 1200; i++) {
      // Values 1..1200; buffer retains last 1000 (201..1200).
      recordHttpSample("GET /api/matches", i, i <= 250 ? 500 : 200);
    }

    const snap = getMetricsSnapshot();
    const route = snap.routes["GET /api/matches"];
    expect(route).toBeDefined();
    expect(route!.count).toBe(1000);
    expect(route!.p50Ms).toBe(700);
    expect(route!.p95Ms).toBe(1150);
    expect(route!.p99Ms).toBe(1190);
    expect(route!.errorRate).toBeCloseTo(250 / 1200, 3);
  });

  it("records wsFanout percentiles and logs warning when exceeding 1000ms", () => {
    const warnSpy = vi.spyOn(logger, "warn").mockImplementation(() => {});
    recordBallFanout(12);
    recordBallFanout(25);
    recordBallFanout(1450);

    const snap = getMetricsSnapshot();
    expect(snap.wsFanout.count).toBeGreaterThanOrEqual(3);
    expect(snap.wsFanout.p95Ms).toBeGreaterThanOrEqual(1450);
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});
