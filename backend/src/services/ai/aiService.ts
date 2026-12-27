import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env.js";
import { pool } from "../../db/pool.js";
import { wsHub } from "../ws/wsHub.js";
import { computeScoreboard } from "../scoreboard.js";
import { logger } from "../../utils/logger.js";
import { withSpan } from "../../config/telemetry.js";

export type AiProvider = "gemini" | "fallback";

const PROFANITY_REGEX =
  /\b(fuck\w*|shit\w*|bitch\w*|asshole\w*|bastard\w*|idiot\w*|moron\w*|stupid|kill\s+yourself|shut\s+up|slur|nigger\w*|faggot\w*|cunt\w*|dick\w*|pussy)\b/i;

function hasKey(): boolean {
  return Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim());
}

function getClient(): GoogleGenAI | null {
  if (!hasKey()) return null;
  return new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
}

function extractAiErrorDetails(err: unknown): { errorMessage: string; errorStatus: number | string | null } {
  if (!err || typeof err !== "object") {
    return { errorMessage: String(err), errorStatus: null };
  }
  const rec = err as Record<string, unknown>;
  const errorStatus =
    typeof rec.status === "number" || typeof rec.status === "string"
      ? rec.status
      : typeof rec.statusCode === "number" || typeof rec.statusCode === "string"
        ? rec.statusCode
        : typeof rec.code === "number" || typeof rec.code === "string"
          ? rec.code
          : null;
  const errorMessage =
    typeof rec.message === "string" && rec.message.trim()
      ? rec.message
      : String(err);
  return { errorMessage, errorStatus };
}

function logAiSuccess(op: string, extra?: Record<string, unknown>): void {
  logger.info(
    { ai_provider: "gemini", model: env.LLM_MODEL, op, ...extra },
    "Gemini AI call succeeded"
  );
}

const completedSummaries = new Set<string>();
let geminiCooldownUntil = 0;

const DEFAULT_COOLDOWN_MS = 120_000;
const MIN_COOLDOWN_MS = 30_000;
const MAX_COOLDOWN_MS = 600_000;

export function clearSummaryCache(matchId: string): void {
  const prefix = `${matchId}:`;
  for (const key of completedSummaries) {
    if (key.startsWith(prefix)) {
      completedSummaries.delete(key);
    }
  }
}

export function isGeminiInCooldown(): boolean {
  return Date.now() < geminiCooldownUntil;
}

function isRateLimitError(err: unknown): boolean {
  const { errorMessage, errorStatus } = extractAiErrorDetails(err);
  if (Number(errorStatus) === 429 || String(errorStatus).toUpperCase() === "RESOURCE_EXHAUSTED") {
    return true;
  }
  return /\b429\b|RESOURCE_EXHAUSTED|quota exceeded/i.test(errorMessage);
}

function parseRetryDelayMs(err: unknown): number {
  const { errorMessage } = extractAiErrorDetails(err);
  const jsonDelayMatch = errorMessage.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
  if (jsonDelayMatch?.[1]) {
    const ms = Math.ceil(Number(jsonDelayMatch[1]) * 1000);
    if (Number.isFinite(ms) && ms > 0) {
      return Math.min(MAX_COOLDOWN_MS, Math.max(MIN_COOLDOWN_MS, ms));
    }
  }
  const textDelayMatch = errorMessage.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
  if (textDelayMatch?.[1]) {
    const ms = Math.ceil(Number(textDelayMatch[1]) * 1000);
    if (Number.isFinite(ms) && ms > 0) {
      return Math.min(MAX_COOLDOWN_MS, Math.max(MIN_COOLDOWN_MS, ms));
    }
  }
  return DEFAULT_COOLDOWN_MS;
}

function activateCooldown(op: string, err: unknown): void {
  const wasActive = isGeminiInCooldown();
  const delayMs = parseRetryDelayMs(err);
  geminiCooldownUntil = Date.now() + delayMs;
  if (!wasActive) {
    const { errorStatus } = extractAiErrorDetails(err);
    logger.warn(
      {
        event: "gemini_cooldown_activated",
        ai_provider: "fallback",
        model: env.LLM_MODEL,
        op,
        errorStatus,
        retryDelayMs: delayMs,
        cooldownUntilIso: new Date(geminiCooldownUntil).toISOString(),
      },
      "Gemini 429/RESOURCE_EXHAUSTED — entering cooldown circuit breaker"
    );
  }
}

function logAiFallback(op: string, err: unknown, extra?: Record<string, unknown>): void {
  if (isRateLimitError(err)) {
    activateCooldown(op, err);
    return;
  }
  if (isGeminiInCooldown()) {
    return;
  }
  const { errorMessage, errorStatus } = extractAiErrorDetails(err);
  logger.warn(
    {
      event: "llm_fallback",
      ai_provider: "fallback",
      model: env.LLM_MODEL,
      op,
      errorMessage,
      errorStatus,
      ...extra,
    },
    "LLM fallback triggered"
  );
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

export async function moderateChat(text: string): Promise<{ allowed: boolean; reason: string; provider: AiProvider }> {
  if (PROFANITY_REGEX.test(text)) {
    return { allowed: false, reason: "Profanity detected", provider: "fallback" };
  }
  const client = getClient();
  if (!client || isGeminiInCooldown()) {
    if (!client) logAiFallback("moderateChat", new Error("GEMINI_API_KEY missing"));
    return { allowed: true, reason: client ? "cooldown" : "no-key", provider: "fallback" };
  }

  try {
    const response = await withAbortTimeout(3500, (abortSignal) =>
      client.models.generateContent({
        model: env.LLM_MODEL,
        contents: `Moderate this chat message for a live sports match. Return JSON only: {"allowed": boolean, "reason": string}. Message: ${JSON.stringify(text)}`,
        config: { temperature: 0, responseMimeType: "application/json", abortSignal },
      })
    );
    const raw = (response.text ?? "").trim();
    const parsed = JSON.parse(raw) as { allowed?: boolean; reason?: string };
    if (typeof parsed.allowed === "boolean") {
      logAiSuccess("moderateChat");
      return { allowed: parsed.allowed, reason: parsed.reason ?? "", provider: "gemini" };
    }
    logAiFallback("moderateChat", new Error("Invalid moderation JSON response"));
    return { allowed: true, reason: "fallback", provider: "fallback" };
  } catch (err) {
    logAiFallback("moderateChat", err);
    return { allowed: true, reason: "fallback", provider: "fallback" };
  }
}

export async function generateBallCommentary(
  matchId: string,
  ball: {
    seq: number;
    ballInOver?: number;
    isLegal?: boolean;
    batter: string;
    bowler: string;
    runsBatter: number;
    runsExtra: number;
    extraType: string;
    isWicket: boolean;
    wicketType: string | null;
  }
): Promise<void> {
  const seq = ball.seq;
  const isEndOfOver = Boolean(ball.isLegal && ball.ballInOver === 6);
  const isHighImpact =
    ball.isWicket || ball.runsBatter === 4 || ball.runsBatter === 6 || isEndOfOver;

  let commentary: string;
  if (!isHighImpact) {
    // Save free-tier Gemini quota for key moments and Ask the Match.
    commentary = deterministicCommentary(ball);
  } else if (isGeminiInCooldown()) {
    commentary = deterministicCommentary(ball);
  } else if (hasKey()) {
    try {
      const client = getClient()!;
      const response = await withAbortTimeout(6000, (abortSignal) =>
        client.models.generateContent({
          model: env.LLM_MODEL,
          contents: `Write a crisp cricket commentary line (max 140 chars) for this ball: batter=${ball.batter}, bowler=${ball.bowler}, runsBatter=${ball.runsBatter}, runsExtra=${ball.runsExtra}, extraType=${ball.extraType}, isWicket=${ball.isWicket}, wicketType=${ball.wicketType}. Return only the commentary text.`,
          config: { temperature: 0.2, maxOutputTokens: 60, abortSignal },
        })
      );
      const text = (response.text ?? "").trim().slice(0, 140);
      if (text.length > 0) {
        commentary = text;
        logAiSuccess("commentary", { matchId, seq });
      } else {
        logAiFallback("commentary", new Error("Empty commentary response"), { matchId, seq });
        commentary = deterministicCommentary(ball);
      }
    } catch (err) {
      logAiFallback("commentary", err, { matchId, seq });
      commentary = deterministicCommentary(ball);
    }
  } else {
    logAiFallback("commentary", new Error("GEMINI_API_KEY missing"), { matchId, seq });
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

function deterministicCommentary(ball: {
  batter: string;
  bowler: string;
  runsBatter: number;
  runsExtra: number;
  extraType: string;
  isWicket: boolean;
  wicketType: string | null;
}): string {
  if (ball.isWicket) return `${ball.bowler} gets ${ball.batter} out (${ball.wicketType ?? "wicket"})!`;
  const total = ball.runsBatter + ball.runsExtra;
  if (ball.extraType !== "none") return `${ball.extraType.replace("_", " ")} - ${ball.batter} gets ${ball.runsExtra} extra.`;
  if (total === 0) return `${ball.bowler} to ${ball.batter}: dot ball.`;
  if (total === 4) return `${ball.batter} drives ${ball.bowler} for FOUR!`;
  if (total === 6) return `${ball.batter} launches ${ball.bowler} for SIX!`;
  return `${ball.batter} takes ${total} off ${ball.bowler}.`;
}

export async function askTheMatch(
  matchId: string,
  question: string
): Promise<{ answer: string; grounded: boolean; provider: AiProvider }> {
  return withSpan("askTheMatch", { "match.id": matchId }, async (span) => {
    const factPack = await buildFactPack(matchId);

    if (!hasKey() || isGeminiInCooldown()) {
      if (!hasKey()) {
        logAiFallback("askTheMatch", new Error("GEMINI_API_KEY missing"), { matchId });
      }
      const res = deterministicAsk(question, factPack);
      span.setAttribute("ai.grounded", res.grounded);
      span.setAttribute("ai.provider", "fallback");
      return { ...res, provider: "fallback" };
    }

    try {
      const client = getClient()!;
      const response = await withAbortTimeout(10000, (abortSignal) =>
        client.models.generateContent({
          model: env.LLM_MODEL,
          contents: [
            "You are a cricket match analyst for Krickbuzz Live.",
            "Answer ONLY from the provided JSON fact pack.",
            "You MAY answer questions about the current match (scoreboard, batters, bowlers, overs, lastBalls) AND questions about other matches in liveMatches or upcomingMatches (e.g., 'What is the next match?' or 'Which live matches are happening?').",
            "Refuse questions about weather, pitch reports, injuries, future match predictions, or anything not present in the fact pack.",
            'If unsupported, return JSON {"supported": false, "answer": "The stored match data does not contain that information."}.',
            'Otherwise return JSON {"supported": true, "answer": "<concise answer>"}.',
            `Fact pack: ${JSON.stringify(factPack)}.`,
            `Question: ${JSON.stringify(question)}`,
          ].join(" "),
          config: { temperature: 0, responseMimeType: "application/json", abortSignal },
        })
      );
      const raw = (response.text ?? "").trim();
      const parsed = JSON.parse(raw) as { supported?: boolean; answer?: string };
      if (!parsed.supported) {
        logAiSuccess("askTheMatch", { matchId, grounded: false });
        span.setAttribute("ai.grounded", false);
        span.setAttribute("ai.provider", "gemini");
        return {
          answer: parsed.answer ?? "The stored match data does not contain that information.",
          grounded: false,
          provider: "gemini",
        };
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
          logAiSuccess("askTheMatch", { matchId, grounded: false, rejectedUnverifiedNumber: n });
          span.setAttribute("ai.grounded", false);
          span.setAttribute("ai.provider", "gemini");
          return {
            answer: "The stored match data does not contain that information.",
            grounded: false,
            provider: "gemini",
          };
        }
      }
      logAiSuccess("askTheMatch", { matchId, grounded: true });
      span.setAttribute("ai.grounded", true);
      span.setAttribute("ai.provider", "gemini");
      return { answer, grounded: true, provider: "gemini" };
    } catch (err) {
      logAiFallback("askTheMatch", err, { matchId });
      const res = deterministicAsk(question, factPack);
      span.setAttribute("ai.grounded", res.grounded);
      span.setAttribute("ai.provider", "fallback");
      return { ...res, provider: "fallback" };
    }
  });
}

interface MatchScheduleFact {
  id: string;
  title: string;
  teamA: string;
  teamB: string;
  status: string;
  source: string;
  matchType: string | null;
  venue: string | null;
  dateTimeGMT: string | null;
  statusText: string | null;
}

interface FactPack {
  scoreboard: { runs: number; wickets: number; overs: string; runRate: number; extras: number };
  topBatters: Array<{ name: string; runs: number }>;
  topBowlers: Array<{ name: string; wickets: number }>;
  overTotals: Array<{ over: number; runs: number }>;
  lastBalls: Array<{ seq: number; batter: string; bowler: string; runs: number; wicket: boolean }>;
  liveMatches: MatchScheduleFact[];
  upcomingMatches: MatchScheduleFact[];
}

function mapScheduleRow(row: Record<string, unknown>): MatchScheduleFact {
  return {
    id: String(row.id ?? ""),
    title: String(row.title ?? ""),
    teamA: String(row.team_a ?? ""),
    teamB: String(row.team_b ?? ""),
    status: String(row.status ?? ""),
    source: String(row.source ?? "simulator"),
    matchType: typeof row.match_type === "string" ? row.match_type : null,
    venue: typeof row.venue === "string" ? row.venue : null,
    dateTimeGMT:
      row.date_time_gmt instanceof Date
        ? row.date_time_gmt.toISOString()
        : typeof row.date_time_gmt === "string"
          ? row.date_time_gmt
          : null,
    statusText: typeof row.status_text === "string" ? row.status_text : null,
  };
}

async function buildFactPack(matchId: string): Promise<FactPack> {
  const [ballsRes, liveRes, upcomingRes] = await Promise.all([
    pool.query(
      "SELECT seq, innings, over, batter, bowler, runs_batter, runs_extra, extra_type, is_legal, is_wicket FROM balls WHERE match_id = $1 ORDER BY seq ASC",
      [matchId]
    ),
    pool.query(
      `SELECT id, title, team_a, team_b, status, source, match_type, venue, date_time_gmt, status_text
       FROM matches
       WHERE status = 'live'
       ORDER BY CASE WHEN id = 'demo' THEN 0 WHEN source = 'live_api' THEN 1 ELSE 2 END ASC,
                updated_at DESC
       LIMIT 10`
    ),
    pool.query(
      `SELECT id, title, team_a, team_b, status, source, match_type, venue, date_time_gmt, status_text
       FROM matches
       WHERE status = 'upcoming'
         AND date_time_gmt >= NOW() - INTERVAL '6 hours'
       ORDER BY date_time_gmt ASC
       LIMIT 10`
    ),
  ]);

  const balls = ballsRes.rows;
  const recordBalls = balls.map((b) => ({
    runs_batter: Number(b.runs_batter),
    runs_extra: Number(b.runs_extra),
    extra_type: String(b.extra_type ?? "none"),
    is_legal: Boolean(b.is_legal),
    is_wicket: Boolean(b.is_wicket),
  }));
  const sb = computeScoreboard(recordBalls);

  // top batters & bowlers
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
    liveMatches: liveRes.rows.map((r) => mapScheduleRow(r as Record<string, unknown>)),
    upcomingMatches: upcomingRes.rows.map((r) => mapScheduleRow(r as Record<string, unknown>)),
  };
}

function deterministicAsk(question: string, factPack: FactPack): { answer: string; grounded: boolean } {
  const q = question.toLowerCase();
  if (/weather|pitch|injur|predict|who will win|odds/.test(q)) {
    return { answer: "The stored match data does not contain that information.", grounded: false };
  }
  if (/next match|upcoming match|upcoming fixture|schedule/.test(q)) {
    const next = factPack.upcomingMatches[0];
    if (!next) {
      return { answer: "There are no upcoming matches stored right now.", grounded: true };
    }
    const when = next.dateTimeGMT ? ` at ${next.dateTimeGMT}` : "";
    const where = next.venue ? ` (${next.venue})` : "";
    return {
      answer: `Next match: ${next.title}${where}${when}.`,
      grounded: true,
    };
  }
  if (/live match|happening now|ongoing match|which match/.test(q)) {
    if (factPack.liveMatches.length === 0) {
      return { answer: "No live matches are currently stored.", grounded: true };
    }
    const titles = factPack.liveMatches.slice(0, 5).map((m) => m.title).join(", ");
    return {
      answer: `Live matches right now: ${titles}.`,
      grounded: true,
    };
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

export async function generateInningsSummary(
  matchId: string,
  innings: number,
  options?: { force?: boolean }
): Promise<{ matchId: string; innings: number; highlights: string[]; provider: AiProvider }> {
  const summaryKey = `${matchId}:${innings}`;
  const force = Boolean(options?.force);

  // Guard: run at most once per (matchId, innings) unless explicitly forced by admin.
  if (!force) {
    if (completedSummaries.has(summaryKey)) {
      const existing = await pool
        .query("SELECT highlights FROM innings_summaries WHERE match_id = $1 AND innings = $2 LIMIT 1", [matchId, innings])
        .catch(() => ({ rows: [] as Array<{ highlights?: string[] }> }));
      const highlights = Array.isArray(existing.rows[0]?.highlights)
        ? (existing.rows[0]!.highlights as string[])
        : [];
      return { matchId, innings, highlights, provider: "fallback" };
    }
    try {
      const existing = await pool.query(
        "SELECT highlights FROM innings_summaries WHERE match_id = $1 AND innings = $2 LIMIT 1",
        [matchId, innings]
      );
      if (existing.rows.length > 0 && Array.isArray(existing.rows[0]?.highlights)) {
        completedSummaries.add(summaryKey);
        return {
          matchId,
          innings,
          highlights: existing.rows[0].highlights as string[],
          provider: "fallback",
        };
      }
    } catch {
      // proceed if lookup fails
    }
  }

  completedSummaries.add(summaryKey);

  const factPack = await buildFactPack(matchId);
  const highlights = [
    `Total runs: ${factPack.scoreboard.runs}`,
    `Wickets: ${factPack.scoreboard.wickets}`,
    `Run rate: ${factPack.scoreboard.runRate}`,
  ];
  let provider: AiProvider = "fallback";

  if (hasKey() && !isGeminiInCooldown()) {
    try {
      const client = getClient()!;
      const response = await withAbortTimeout(10000, (abortSignal) =>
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
        provider = "gemini";
        logAiSuccess("inningsSummary", { matchId, innings });
      } else {
        logAiFallback("inningsSummary", new Error("Empty highlights array"), { matchId, innings });
      }
    } catch (err) {
      logAiFallback("inningsSummary", err, { matchId, innings });
    }
  } else if (!hasKey()) {
    logAiFallback("inningsSummary", new Error("GEMINI_API_KEY missing"), { matchId, innings });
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

  return { matchId, innings, highlights, provider };
}
