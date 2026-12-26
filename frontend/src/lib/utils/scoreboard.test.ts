import { describe, expect, it } from "vitest";
import type { Ball } from "@/types/contract";
import { computeScoreboard, formatOvers, normalizeBall } from "./scoreboard";

function makeBall(overrides: Partial<Ball> & { seq: number }): Ball {
  return {
    matchId: "m-1",
    innings: 1,
    over: 0,
    ballInOver: 1,
    batter: "V. Kohli",
    bowler: "M. Starc",
    runsBatter: 0,
    runsExtra: 0,
    extraType: null,
    isLegal: true,
    isWicket: false,
    wicketType: null,
    commentary: "",
    createdAt: "2026-12-21T10:00:00.000Z",
    ...overrides,
  };
}

describe("computeScoreboard", () => {
  it("handles zero balls cleanly without NaN or Infinity", () => {
    const result = computeScoreboard([]);
    expect(result.runs).toBe(0);
    expect(result.wickets).toBe(0);
    expect(result.legalBalls).toBe(0);
    expect(result.overs).toBe("0.0");
    expect(result.runRate).toBe(0);
    expect(result.lastTenBalls).toEqual([]);
    expect(result.battingCard).toEqual([]);
    expect(result.bowlingCard).toEqual([]);
    expect(result.fallOfWickets).toEqual([]);
    expect(result.extras.total).toBe(0);
  });

  it("handles only wides and no-balls (0 legal balls)", () => {
    const balls: Ball[] = [
      makeBall({
        seq: 1,
        runsExtra: 1,
        extraType: "wide",
        isLegal: false,
      }),
      makeBall({
        seq: 2,
        runsBatter: 4,
        runsExtra: 1,
        extraType: "no_ball",
        isLegal: false,
      }),
    ];

    const result = computeScoreboard(balls);
    expect(result.runs).toBe(6);
    expect(result.legalBalls).toBe(0);
    expect(result.overs).toBe("0.0");
    expect(result.runRate).toBe(0);
    expect(result.extras).toEqual({
      total: 2,
      wides: 1,
      noBalls: 1,
      byes: 0,
      legByes: 0,
      penalties: 0,
    });

    // Batter does NOT face wide, DOES face no-ball
    expect(result.battingCard[0]).toMatchObject({
      name: "V. Kohli",
      runs: 4,
      ballsFaced: 1,
      fours: 1,
      strikeRate: 400,
    });

    // Bowler concedes runs on both wide and no-ball, 0 legal balls
    expect(result.bowlingCard[0]).toMatchObject({
      name: "M. Starc",
      legalBalls: 0,
      overs: "0.0",
      runsConceded: 6,
      economy: 0,
    });
  });

  it("computes overs, wickets, run-outs, byes, maidens, and deduplicates out-of-order balls", () => {
    const balls: Ball[] = [
      // Deliberately out of order
      makeBall({
        seq: 4,
        ballInOver: 3,
        runsBatter: 6,
        batter: "R. Sharma",
      }),
      makeBall({
        seq: 1,
        ballInOver: 1,
        runsBatter: 4,
        batter: "V. Kohli",
      }),
      makeBall({
        seq: 2,
        ballInOver: 1,
        runsExtra: 1,
        extraType: "wide",
        isLegal: false,
        batter: "V. Kohli",
      }),
      makeBall({
        seq: 3,
        ballInOver: 2,
        isWicket: true,
        wicketType: "caught",
        batter: "V. Kohli",
      }),
      // Duplicate seq 3 should not double-count
      makeBall({
        seq: 3,
        ballInOver: 2,
        isWicket: true,
        wicketType: "caught",
        batter: "V. Kohli",
        commentary: "Updated commentary",
      }),
      makeBall({
        seq: 5,
        ballInOver: 4,
        runsExtra: 2,
        extraType: "bye",
        batter: "R. Sharma",
      }),
      makeBall({
        seq: 6,
        ballInOver: 5,
        isWicket: true,
        wicketType: "run_out",
        batter: "R. Sharma",
      }),
      makeBall({
        seq: 7,
        ballInOver: 6,
        runsBatter: 1,
        batter: "S. Gill",
      }),
      // Maiden second over by J. Hazlewood (6 dot balls)
      ...[8, 9, 10, 11, 12, 13].map((seq, idx) =>
        makeBall({
          seq,
          over: 1,
          ballInOver: idx + 1,
          bowler: "J. Hazlewood",
          batter: "S. Gill",
        })
      ),
    ];

    const result = computeScoreboard(balls);

    // Total runs: 4 + 1(wd) + 0(W) + 6 + 2(bye) + 0(run_out) + 1 + 0 = 14
    expect(result.runs).toBe(14);
    expect(result.wickets).toBe(2);
    expect(result.legalBalls).toBe(12);
    expect(result.overs).toBe("2.0");
    expect(result.runRate).toBe(7);

    // Extras: 1 wide + 2 byes = 3
    expect(result.extras).toEqual({
      total: 3,
      wides: 1,
      noBalls: 0,
      byes: 2,
      legByes: 0,
      penalties: 0,
    });

    // Fall of wickets uses exact score & overs at dismissal
    expect(result.fallOfWickets).toEqual([
      {
        wicketNumber: 1,
        score: 5,
        overs: "0.2",
        batter: "V. Kohli",
        bowler: "M. Starc",
        wicketType: "caught",
        seq: 3,
      },
      {
        wicketNumber: 2,
        score: 13,
        overs: "0.5",
        batter: "R. Sharma",
        bowler: "M. Starc",
        wicketType: "run_out",
        seq: 6,
      },
    ]);

    // Starc: 12 runs conceded (2 byes excluded), 1 wicket (run_out excluded)
    expect(result.bowlingCard[0]).toMatchObject({
      name: "M. Starc",
      legalBalls: 6,
      overs: "1.0",
      maidens: 0,
      runsConceded: 12,
      wickets: 1,
      economy: 12,
    });

    // Hazlewood: 1 maiden over
    expect(result.bowlingCard[1]).toMatchObject({
      name: "J. Hazlewood",
      legalBalls: 6,
      overs: "1.0",
      maidens: 1,
      runsConceded: 0,
      wickets: 0,
      economy: 0,
    });

    // Last ten balls caps at 10 ordered by seq
    expect(result.lastTenBalls).toHaveLength(10);
    expect(result.lastTenBalls[0]?.seq).toBe(4);
    expect(result.lastTenBalls[9]?.seq).toBe(13);

    expect(formatOvers(11)).toBe("1.5");
  });

  it("normalizes snake_case REST rows and never produces NaN", () => {
    const rawSnake = [
      {
        match_id: "demo",
        seq: "1",
        innings: 1,
        over: 1,
        ball_in_over: "1",
        batter: "V. Kohli",
        bowler: "M. Starc",
        runs_batter: "4",
        runs_extra: 0,
        extra_type: "none",
        is_legal: true,
        is_wicket: false,
        wicket_type: null,
        commentary: "Cracked through cover!",
        created_at: "2026-12-26T10:00:00.000Z",
      },
      {
        match_id: "demo",
        seq: 2,
        innings: 1,
        over: 1,
        ball_in_over: 2,
        batter: "V. Kohli",
        bowler: "M. Starc",
        runs_batter: undefined,
        runs_extra: "1",
        extra_type: "wide",
        is_legal: false,
        is_wicket: false,
        wicket_type: null,
        commentary: null,
        created_at: "2026-12-26T10:00:03.000Z",
      },
    ];

    const normalized = rawSnake.map(normalizeBall);
    expect(normalized[0]?.runsBatter).toBe(4);
    expect(normalized[0]?.ballInOver).toBe(1);
    expect(normalized[1]?.runsBatter).toBe(0);
    expect(normalized[1]?.runsExtra).toBe(1);

    const sb = computeScoreboard(normalized);
    expect(sb.runs).toBe(5);
    expect(sb.wickets).toBe(0);
    expect(sb.legalBalls).toBe(1);
    expect(sb.overs).toBe("0.1");
    expect(sb.runRate).toBe(30);
    expect(Number.isNaN(sb.runs)).toBe(false);
    expect(Number.isNaN(sb.runRate)).toBe(false);
    expect(sb.battingCard[0]?.strikeRate).toBe(400);
    expect(sb.bowlingCard[0]?.economy).toBe(30);
  });
});
