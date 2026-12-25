import { describe, expect, it } from "vitest";
import { withSpan } from "../../src/config/telemetry.js";

describe("OpenTelemetry no-op fallback", () => {
  it("executes wrapped callbacks cleanly and propagates return values when OTEL endpoint is unset", async () => {
    const result = await withSpan("testSpan", { "match.id": "demo" }, async (span) => {
      span.setAttribute("ball.seq", 7);
      return 42;
    });
    expect(result).toBe(42);
  });

  it("propagates errors without swallowing them", async () => {
    await expect(
      withSpan("failingSpan", { "match.id": "demo" }, async () => {
        throw new Error("boom");
      })
    ).rejects.toThrow("boom");
  });
});
