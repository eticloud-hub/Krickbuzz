import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { pool } from "../../src/db/pool.js";
import { recordBall } from "../../src/services/matchService.js";

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("concurrent ball recording", () => {
  const matchId = `conc-${Date.now()}`;

  beforeAll(async () => {
    await pool.query(
      "INSERT INTO matches (id, title, team_a, team_b, status, current_innings, current_seq) VALUES ($1,$2,$3,$4,'live',1,0)",
      [matchId, "Conc", "A", "B"]
    );
  });

  afterAll(async () => {
    await pool.query("DELETE FROM matches WHERE id = $1 OR (id <> 'demo' AND id LIKE 'conc-%')", [matchId]);
  });

  it("serializes 20 concurrent recordBall calls into distinct seqs", async () => {
    const inputs = Array.from({ length: 20 }, (_, i) => ({
      innings: 1 as 1 | 2,
      batter: `b${i}`,
      bowler: "bw",
      runsBatter: 1,
      runsExtra: 0,
      extraType: "none" as const,
      isWicket: false,
      wicketType: null,
      commentary: null,
    }));

    const results = await Promise.all(inputs.map((inp) => recordBall(matchId, inp)));
    const seqs = results.map((r) => r.seq).sort((a, b) => a - b);
    expect(seqs).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(new Set(seqs).size).toBe(20);
  }, 60000);
});
