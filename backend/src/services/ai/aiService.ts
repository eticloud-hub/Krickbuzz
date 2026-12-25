import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env.js";
import { pool } from "../../db/pool.js";
import { wsHub } from "../ws/wsHub.js";
import { computeScoreboard } from "../scoreboard.js";
import { logger } from "../../utils/logger.js";
import { withSpan } from "../../config/telemetry.js";

const PROFANITY_REGEX = /\b(fuck|shit|bitch|asshole|bastard|slur|nigger|faggot|cunt|dick|pussy)\b/i;

function hasKey(): boolean {
  return Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim());
}

function getClient(): GoogleGenAI | null {
  if (!hasKey()) return null;
  return new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
}

async function withAbortTimeout<T>(
  ms: number,
  fn: (signal: AbortSignal) => Promise<T>
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error("timeout")), ms);
  try {
    return await Promise.race([
      fn(controller.signal),
      new Promise<T>((_, reject) => {
        controller.signal.addEventListener(
          "abort",
          () => reject(new Error("timeout")),
          { once: true }
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function moderateChat(text: string): Promise<{ allowed: boolean; reason: string }> {
  if (PROFANITY_REGEX.test(text)) {
    return { allowed: false, reason: "Profanity detected" };
  }
  const client = getClient();
  if (!client) return { allowed: true, reason: "no-key" };

  try {
    const response = await withAbortTimeout(2500, (abortSignal) =>
      client.models.generateContent({
        model: env.LLM_MODEL,
        contents: `Moderate this chat message for a live sports match. Return JSON only: {"allowed": boolean, "reason": string}. Message: ${JSON.stringify(text)}`,
        config: { temperature: 0, responseMimeType: "application/json", abortSignal },
      })
    );
    const raw = (response.text ?? "").trim();
    const parsed = JSON.parse(raw) as { allowed?: boolean; reason?: string };
    if (typeof parsed.allowed === "boolean") {
      return { allowed: parsed.allowed, reason: parsed.reason ?? "" };
    }
    return { allowed: true, reason: "fallback" };
  } catch (err) {
    logger.warn({ event: "llm_fallback", err, op: "moderateChat" }, "LLM moderation fallback");
    return { allowed: true, reason: "fallback" };
  }
}

export async function generateBallCommentary(matchId: string, ball: { seq: number; batter: string; bowler: string; runsBatter: number; runsExtra: number; extraType: string; isWicket: boolean; wicketType: string | null }): Promise<void> {
  const seq = ball.seq;

  let commentary: string;
  if (hasKey()) {
    try {
      const client = getClient()!;
      const response = await withAbortTimeout(4000, (abortSignal) =>
        client.models.generateContent({
          model: env.LLM_MODEL,
          contents: `Write a crisp cricket commentary line (max 140 chars) for this ball: batter=${ball.batter}, bowler=${ball.bowler}, runsBatter=${ball.runsBatter}, runsExtra=${ball.runsExtra}, extraType=${ball.extraType}, isWicket=${ball.isWicket}, wicketType=${ball.wicketType}. Return only the commentary text.`,
          config: { temperature: 0.2, maxOutputTokens: 60, abortSignal },
        })
      );
      const text = (response.text ?? "").trim().slice(0, 140);
      commentary = text.length > 0 ? text : deterministicCommentary(ball);
    } catch (err) {
      logger.warn({ event: "llm_fallback", err, matchId, seq, op: "commentary" }, "LLM commentary fallback");
      commentary = deterministicCommentary(ball);
    }
  } else {
    logger.info({ event: "llm_fallback", matchId, seq, op: "commentary", reason: "no-key" }, "Using deterministic commentary");
    commentary = deterministicCommentary(ball);
  }

  try {
    await pool.query("UPDATE balls SET commentary = $1 WHERE match_id = $2 AND seq = $3", [commentary, matchId, seq]);
  } catch {
    // ignore
  }

  try {
    wsHub.publish({ type: "commentary_update", matchId, seq, commentary } as never);
  } catch {
    // ignore
  }
}

function deterministicCommentary(ball: { batter: string; bowler: string; runsBatter: number; runsExtra: number; extraType: string; isWicket: boolean; wicketType: string | null }): string {
  if (ball.isWicket) return `${ball.bowler} gets ${ball.batter} out (${ball.wicketType ?? "wicket"})!`;
  const total = ball.runsBatter + ball.runsExtra;
  if (ball.extraType !== "none") return `${ball.extraType.replace("_", " ")} - ${ball.batter} gets ${ball.runsExtra} extra.`;
  if (total === 0) return `${ball.bowler} to ${ball.batter}: dot ball.`;
  if (total === 4) return `${ball.batter} drives ${ball.bowler} for FOUR!`;
  if (total === 6) return `${ball.batter} launches ${ball.bowler} for SIX!`;
  return `${ball.batter} takes ${total} off ${ball.bowler}.`;
}

export async function askTheMatch(matchId: string, question: string): Promise<{ answer: string; grounded: boolean }> {
  return withSpan("askTheMatch", { "match.id": matchId }, async (span) => {
    const factPack = await buildFactPack(matchId);

    if (!hasKey()) {
      const res = deterministicAsk(question, factPack);
      span.setAttribute("ai.grounded", res.grounded);
      span.setAttribute("ai.fallback", true);
      return res;
    }

    try {
      const client = getClient()!;
      const response = await withAbortTimeout(6000, (abortSignal) =>
        client.models.generateContent({
          model: env.LLM_MODEL,
          contents: `You are a cricket match analyst. Answer ONLY from the provided JSON fact pack. If the question cannot be answered from the data, return JSON {"supported": false, "answer": "The stored match data does not contain that information."}. Otherwise return JSON {"supported": true, "answer": "<answer>"}. Fact pack: ${JSON.stringify(factPack)}. Question: ${JSON.stringify(question)}`,
          config: { temperature: 0, responseMimeType: "application/json", abortSignal },
        })
      );
      const raw = (response.text ?? "").trim();
      const parsed = JSON.parse(raw) as { supported?: boolean; answer?: string };
      if (!parsed.supported) {
        span.setAttribute("ai.grounded", false);
        return { answer: parsed.answer ?? "The stored match data does not contain that information.", grounded: false };
      }
      const answer = parsed.answer ?? "";
      // Numeric post-check: verify standalone numbers exist in fact pack.
      const factNumbers = new Set<string>();
      const factStr = JSON.stringify(factPack);
      const numMatches = factStr.match(/\d+/g) ?? [];
      for (const n of numMatches) factNumbers.add(n);
      const answerNums = answer.match(/\b\d+\b/g) ?? [];
      for (const n of answerNums) {
        if (!factNumbers.has(n) && Number(n) > 12) {
          span.setAttribute("ai.grounded", false);
          return { answer: "The stored match data does not contain that information.", grounded: false };
        }
      }
      span.setAttribute("ai.grounded", true);
      return { answer, grounded: true };
    } catch (err) {
      logger.warn({ event: "llm_fallback", err, matchId, op: "askTheMatch" }, "LLM ask fallback");
      const res = deterministicAsk(question, factPack);
      span.setAttribute("ai.grounded", res.grounded);
      span.setAttribute("ai.fallback", true);
      return res;
    }
  });
}

interface FactPack {
  scoreboard: { runs: number; wickets: number; overs: string; runRate: number; extras: number };
  topBatters: Array<{ name: string; runs: number }>;
  topBowlers: Array<{ name: string; wickets: number }>;
  overTotals: Array<{ over: number; runs: number }>;
  lastBalls: Array<{ seq: number; batter: string; bowler: string; runs: number; wicket: boolean }>;
}

async function buildFactPack(matchId: string): Promise<FactPack> {
  const ballsRes = await pool.query(
    "SELECT seq, innings, over, batter, bowler, runs_batter, runs_extra, is_wicket FROM balls WHERE match_id = $1 ORDER BY seq ASC",
    [matchId]
  );
  const balls = ballsRes.rows;
  const recordBalls = balls.map((b) => ({
    runs_batter: Number(b.runs_batter),
    runs_extra: Number(b.runs_extra),
    extra_type: "none",
    is_legal: true,
    is_wicket: Boolean(b.is_wicket),
  }));
  const sb = computeScoreboard(recordBalls);

  // top batters
  const batterMap = new Map<string, number>();
  const bowlerMap = new Map<string, number>();
  for (const b of balls) {
    batterMap.set(b.batter, (batterMap.get(b.batter) ?? 0) + Number(b.runs_batter));
    if (b.is_wicket) bowlerMap.set(b.bowler, (bowlerMap.get(b.bowler) ?? 0) + 1);
  }
  const topBatters = [...batterMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, runs]) => ({ name, runs }));
  const topBowlers = [...bowlerMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, wickets]) => ({ name, wickets }));

  // over totals
  const overMap = new Map<number, number>();
  for (const b of balls) {
    overMap.set(b.over, (overMap.get(b.over) ?? 0) + Number(b.runs_batter) + Number(b.runs_extra));
  }
  const overTotals = [...overMap.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([over, runs]) => ({ over, runs }));

  const lastBalls = balls.slice(-12).map((b) => ({
    seq: Number(b.seq),
    batter: b.batter,
    bowler: b.bowler,
    runs: Number(b.runs_batter) + Number(b.runs_extra),
    wicket: Boolean(b.is_wicket),
  }));

  const extras = balls.reduce((acc, b) => acc + Number(b.runs_extra), 0);

  return {
    scoreboard: { runs: sb.runs, wickets: sb.wickets, overs: sb.overs, runRate: sb.runRate, extras },
    topBatters,
    topBowlers,
    overTotals,
    lastBalls,
  };
}

function deterministicAsk(question: string, factPack: FactPack): { answer: string; grounded: boolean } {
  const q = question.toLowerCase();
  if (/weather|pitch|injur|predict/.test(q)) {
    return { answer: "The stored match data does not contain that information.", grounded: false };
  }
  if (/top scorer|most runs|highest scorer/.test(q)) {
    const top = factPack.topBatters[0];
    if (!top) return { answer: "No batting data available.", grounded: true };
    return { answer: `${top.name} is the top scorer with ${top.runs} runs.`, grounded: true };
  }
  if (/most wicket/.test(q)) {
    const top = factPack.topBowlers[0];
    if (!top) return { answer: "No bowling data available.", grounded: true };
    return { answer: `${top.name} has the most wickets with ${top.wickets}.`, grounded: true };
  }
  if (/run rate/.test(q)) {
    return { answer: `Current run rate is ${factPack.scoreboard.runRate}.`, grounded: true };
  }
  if (/score/.test(q)) {
    return {
      answer: `Score is ${factPack.scoreboard.runs}/${factPack.scoreboard.wickets} in ${factPack.scoreboard.overs} overs.`,
      grounded: true,
    };
  }
  return { answer: "The stored match data does not contain that information.", grounded: false };
}

export async function generateInningsSummary(matchId: string, innings: number): Promise<void> {
  const factPack = await buildFactPack(matchId);
  const highlights = [
    `Total runs: ${factPack.scoreboard.runs}`,
    `Wickets: ${factPack.scoreboard.wickets}`,
    `Run rate: ${factPack.scoreboard.runRate}`,
  ];

  if (hasKey()) {
    try {
      const client = getClient()!;
      const response = await withAbortTimeout(5000, (abortSignal) =>
        client.models.generateContent({
          model: env.LLM_MODEL,
          contents: `Summarize this innings in 3 bullet points grounded in the data. Return JSON {"highlights": string[]}. Data: ${JSON.stringify(factPack)}`,
          config: { temperature: 0.2, responseMimeType: "application/json", abortSignal },
        })
      );
      const raw = (response.text ?? "").trim();
      const parsed = JSON.parse(raw) as { highlights?: string[] };
      if (Array.isArray(parsed.highlights) && parsed.highlights.length > 0) {
        highlights.splice(0, highlights.length, ...parsed.highlights.slice(0, 3));
      }
    } catch {
      // keep deterministic
    }
  }

  try {
    await pool.query(
      `INSERT INTO innings_summaries (match_id, innings, highlights)
       VALUES ($1, $2, $3::jsonb)
       ON CONFLICT (match_id, innings) DO UPDATE SET highlights = EXCLUDED.highlights`,
      [matchId, innings, JSON.stringify(highlights)]
    );
  } catch {
    // ignore
  }

  try {
    wsHub.publish({ type: "innings_summary", matchId, innings, highlights } as never);
  } catch {
    // ignore
  }
}
