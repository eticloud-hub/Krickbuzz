import { describe, expect, it } from "vitest";
import {
  inningsQuerySchema,
  makePositiveIntQuerySchema,
  matchIdSchema,
  sinceQuerySchema,
} from "../../src/validators/common.js";

describe("strict SQL input validators", () => {
  it("accepts non-negative integers for since and defaults undefined to 0", () => {
    expect(sinceQuerySchema.parse(undefined)).toBe(0);
    expect(sinceQuerySchema.parse("0")).toBe(0);
    expect(sinceQuerySchema.parse("42")).toBe(42);
  });

  it("rejects negative, float, trailing text, empty, and array values for since", () => {
    for (const bad of ["-1", "-100", "1.5", "10abc", "NaN", "", ["1", "2"], "1; DROP TABLE balls"]) {
      expect(sinceQuerySchema.safeParse(bad).success).toBe(false);
    }
  });

  it("enforces safe matchId format and bounded pagination/innings", () => {
    expect(matchIdSchema.safeParse("demo").success).toBe(true);
    expect(matchIdSchema.safeParse("match_123-abc").success).toBe(true);
    expect(matchIdSchema.safeParse("demo'; DROP TABLE matches;--").success).toBe(false);
    expect(matchIdSchema.safeParse("../etc").success).toBe(false);

    const limitSchema = makePositiveIntQuerySchema(100, 1, 500);
    expect(limitSchema.parse(undefined)).toBe(100);
    expect(limitSchema.parse("50")).toBe(50);
    expect(limitSchema.safeParse("0").success).toBe(false);
    expect(limitSchema.safeParse("501").success).toBe(false);
    expect(limitSchema.safeParse("10abc").success).toBe(false);

    expect(inningsQuerySchema.parse(undefined)).toBe(1);
    expect(inningsQuerySchema.parse("2")).toBe(2);
    expect(inningsQuerySchema.safeParse("3").success).toBe(false);
    expect(inningsQuerySchema.safeParse("1.5").success).toBe(false);
  });
});
