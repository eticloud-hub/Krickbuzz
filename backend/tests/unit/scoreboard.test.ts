import { describe, it, expect } from "vitest";
import { computeScoreboard, BallRecord } from "../../src/services/scoreboard.js";

describe("scoreboard service", () => {
  it("computes 0 for empty balls", () => {
    const sb = computeScoreboard([]);
    expect(sb).toEqual({
      runs: 0,
      wickets: 0,
      overs: "0.0",
      legalBalls: 0,
      runRate: 0,
    });
  });

  it("handles legal balls, wides, no-balls, and wickets correctly", () => {
    const balls: BallRecord[] = [
      { runs_batter: 4, runs_extra: 0, extra_type: "none", is_legal: true, is_wicket: false },
      { runs_batter: 0, runs_extra: 1, extra_type: "wide", is_legal: false, is_wicket: false },
      { runs_batter: 1, runs_extra: 1, extra_type: "no_ball", is_legal: false, is_wicket: false },
      { runs_batter: 0, runs_extra: 0, extra_type: "none", is_legal: true, is_wicket: true },
      { runs_batter: 6, runs_extra: 0, extra_type: "none", is_legal: true, is_wicket: false },
    ];

    const sb = computeScoreboard(balls);
    // runs = 4 + 1 + (1+1) + 0 + 6 = 13
    // wickets = 1
    // legalBalls = 3 (first, fourth, fifth)
    // overs = 0.3
    // runRate = (13 / 3) * 6 = 26.00
    expect(sb.runs).toBe(13);
    expect(sb.wickets).toBe(1);
    expect(sb.legalBalls).toBe(3);
    expect(sb.overs).toBe("0.3");
    expect(sb.runRate).toBe(26);
  });

  it("handles full over and multiple overs", () => {
    const balls: BallRecord[] = Array.from({ length: 8 }, (_, i) => ({
      runs_batter: 1,
      runs_extra: 0,
      extra_type: "none",
      is_legal: true,
      is_wicket: false,
    }));

    const sb = computeScoreboard(balls);
    expect(sb.legalBalls).toBe(8);
    expect(sb.overs).toBe("1.2");
    expect(sb.runs).toBe(8);
    expect(sb.runRate).toBe(6);
  });
});
