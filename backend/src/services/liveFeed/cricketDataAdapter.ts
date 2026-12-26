import { env } from "../../config/env.js";
import { pool } from "../../db/pool.js";
import { wsHub } from "../ws/wsHub.js";
import { logger } from "../../utils/logger.js";

interface CricApiScore {
  r: number;
  w: number;
  o: number;
  inning: string;
}

interface CricApiMatch {
  id: string;
  name: string;
  matchType?: string;
  status?: string;
  venue?: string;
  date?: string;
  dateTimeGMT?: string;
  teams?: string[];
  teamInfo?: Array<{ name: string; shortname?: string }>;
  score?: CricApiScore[];
  matchStarted?: boolean;
  matchEnded?: boolean;
}

interface CricApiInfo {
  hitsToday?: number;
  hitsLimit?: number;
  status?: string;
}

interface CricApiResponse {
  status?: string;
  reason?: string;
  info?: CricApiInfo;
  data?: CricApiMatch[] | { total?: number; currentMatches?: CricApiMatch[]; matches?: CricApiMatch[] };
}

interface EndpointFetchResult {
  matches: CricApiMatch[] | null;
  apiStatus: string;
  hitsToday: number | null;
  hitsLimit: number | null;
}

const PROTECTED_MATCH_IDS = new Set(["demo"]);
const MIN_POLL_INTERVAL_MS = 120_000;
const CRICAPI_TIMEOUT_MS = 5000;

export function isLiveSyncEnabled(): boolean {
  return Boolean(
    env.CRICKET_DATA_API_KEY &&
      env.CRICKET_DATA_API_KEY.trim() &&
      env.ENABLE_LIVE_SYNC === "true"
  );
}

function resolveApiKey(): string {
  const raw = env.CRICKET_DATA_API_KEY?.trim() ?? "";
  // .env may hold either the bare key or a full CricAPI URL with ?apikey=... embedded.
  if (raw.toLowerCase().startsWith("http")) {
    try {
      const url = new URL(raw);
      const key = url.searchParams.get("apikey");
      if (key) return key;
    } catch {
      // fall through
    }
  }
  return raw;
}

function mapStatus(match: CricApiMatch): "upcoming" | "live" | "completed" {
  if (match.matchEnded) return "completed";
  if (match.matchStarted) return "live";
  return "upcoming";
}

function parseDateTimeGmt(match: CricApiMatch): string | null {
  const raw = match.dateTimeGMT ?? match.date;
  if (!raw || typeof raw !== "string") return null;
  // CricAPI returns ISO-like UTC strings sometimes without a trailing Z
  const normalized = /[zZ]|[+-]\d{2}:?\d{2}$/.test(raw) ? raw : `${raw}Z`;
  const ms = Date.parse(normalized);
  if (Number.isNaN(ms)) return null;
  return new Date(ms).toISOString();
}

function extractMatchList(body: CricApiResponse): CricApiMatch[] {
  if (!body.data) return [];
  if (Array.isArray(body.data)) return body.data;
  if (Array.isArray(body.data.currentMatches)) return body.data.currentMatches;
  if (Array.isArray(body.data.matches)) return body.data.matches;
  return [];
}

async function fetchCricApiEndpoint(
  endpoint: "currentMatches" | "matches",
  apiKey: string
): Promise<EndpointFetchResult> {
  const url = `https://api.cricapi.com/v1/${endpoint}?apikey=${encodeURIComponent(apiKey)}&offset=0`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CRICAPI_TIMEOUT_MS);
  let body: CricApiResponse;
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      logger.warn(
        { event: "live_sync", endpoint, httpStatus: response.status },
        "CricAPI HTTP error; skipping endpoint"
      );
      return { matches: null, apiStatus: `http_${response.status}`, hitsToday: null, hitsLimit: null };
    }
    body = (await response.json()) as CricApiResponse;
  } finally {
    clearTimeout(timer);
  }

  const hitsToday = typeof body.info?.hitsToday === "number" ? body.info.hitsToday : null;
  const hitsLimit = typeof body.info?.hitsLimit === "number" ? body.info.hitsLimit : null;
  const apiStatus = body.status ?? "unknown";

  if (body.status && body.status !== "success") {
    logger.warn(
      { event: "live_sync", endpoint, apiStatus, reason: body.reason ?? "unknown", hitsToday, hitsLimit },
      "CricAPI returned non-success status; skipping endpoint"
    );
    return { matches: null, apiStatus, hitsToday, hitsLimit };
  }

  return {
    matches: extractMatchList(body).filter((m) => m.id && !PROTECTED_MATCH_IDS.has(m.id)),
    apiStatus,
    hitsToday,
    hitsLimit,
  };
}

function resolveTeams(match: CricApiMatch): [string, string] {
  const teams =
    match.teams && match.teams.length >= 2
      ? match.teams
      : (match.teamInfo ?? []).map((t) => t.name).slice(0, 2);
  return [teams[0] ?? "Team A", teams[1] ?? "Team B"];
}

function isPlaceholderTeam(name: string): boolean {
  const normalized = name.trim().toLowerCase();
  return !normalized || normalized === "tbc" || normalized === "tbd";
}

function hasNonEmptyScore(score: unknown): boolean {
  return Array.isArray(score) && score.length > 0;
}

function getSkipReason(match: CricApiMatch): string | null {
  if (!match.id) return "missing_id";
  if (PROTECTED_MATCH_IDS.has(match.id)) return "protected_demo";
  const [teamA, teamB] = resolveTeams(match);
  if (isPlaceholderTeam(teamA) || isPlaceholderTeam(teamB)) return "placeholder_team";
  // Keep every real match that has started OR upcoming valid-team fixtures;
  // only drop genuinely empty/past scoreless placeholders.
  if (match.matchStarted === true) return null;
  const dateTimeGmt = parseDateTimeGmt(match);
  if (dateTimeGmt) {
    const startMs = Date.parse(dateTimeGmt);
    if (!Number.isNaN(startMs) && startMs < Date.now() && !hasNonEmptyScore(match.score)) {
      return "past_no_score";
    }
  }
  return null;
}

let pollTimer: ReturnType<typeof setInterval> | null = null;

async function pollOnce(apiKey: string): Promise<void> {
  try {
    const [currentRes, scheduleRes] = await Promise.allSettled([
      fetchCricApiEndpoint("currentMatches", apiKey),
      fetchCricApiEndpoint("matches", apiKey),
    ]);

    const byId = new Map<string, CricApiMatch>();
    let apiStatus = "unknown";
    let hitsToday: number | null = null;
    let hitsLimit: number | null = null;

    if (scheduleRes.status === "fulfilled") {
      apiStatus = scheduleRes.value.apiStatus;
      hitsToday = scheduleRes.value.hitsToday ?? hitsToday;
      hitsLimit = scheduleRes.value.hitsLimit ?? hitsLimit;
      if (scheduleRes.value.matches) {
        for (const m of scheduleRes.value.matches) byId.set(m.id, m);
      }
    } else {
      apiStatus = "network_error";
      logger.warn({ event: "live_sync", endpoint: "matches", err: scheduleRes.reason }, "CricAPI matches fetch failed");
    }

    if (currentRes.status === "fulfilled") {
      apiStatus = currentRes.value.apiStatus !== "unknown" ? currentRes.value.apiStatus : apiStatus;
      hitsToday = currentRes.value.hitsToday ?? hitsToday;
      hitsLimit = currentRes.value.hitsLimit ?? hitsLimit;
      if (currentRes.value.matches) {
        for (const m of currentRes.value.matches) {
          const existing = byId.get(m.id);
          byId.set(m.id, existing ? { ...existing, ...m } : m);
        }
      }
    } else {
      apiStatus = apiStatus === "unknown" ? "network_error" : apiStatus;
      logger.warn({ event: "live_sync", endpoint: "currentMatches", err: currentRes.reason }, "CricAPI currentMatches fetch failed");
    }

    const allFetched = Array.from(byId.values());
    const toUpsert: CricApiMatch[] = [];
    const skippedReasons: Record<string, number> = {};
    for (const m of allFetched) {
      const reason = getSkipReason(m);
      if (reason) {
        skippedReasons[reason] = (skippedReasons[reason] ?? 0) + 1;
      } else {
        toUpsert.push(m);
      }
    }
    let upserted = 0;

    if (toUpsert.length > 0) {
      const values: string[] = [];
      const params: unknown[] = [];
      let idx = 1;
      for (const m of toUpsert) {
        const [teamA, teamB] = resolveTeams(m);
        const status = mapStatus(m);
        const dateTimeGmt = parseDateTimeGmt(m);
        const scoreJson = Array.isArray(m.score) ? JSON.stringify(m.score) : null;
        values.push(
          `($${idx}, $${idx + 1}, $${idx + 2}, $${idx + 3}, $${idx + 4}, 'live_api', $${idx + 5}, $${idx + 6}, $${idx + 7}, $${idx + 8}::timestamptz, $${idx + 9}::jsonb, $${idx + 10}, $${idx + 11})`
        );
        params.push(
          m.id,
          m.name || `${teamA} vs ${teamB}`,
          teamA,
          teamB,
          status,
          m.matchType ?? null,
          m.status ?? null,
          m.venue ?? null,
          dateTimeGmt,
          scoreJson,
          Boolean(m.matchStarted),
          Boolean(m.matchEnded)
        );
        idx += 12;
        upserted += 1;
      }

      await pool.query(
        `INSERT INTO matches (
           id, title, team_a, team_b, status, source,
           match_type, status_text, venue, date_time_gmt,
           score, match_started, match_ended
         )
         VALUES ${values.join(", ")}
         ON CONFLICT (id) DO UPDATE SET
           title = EXCLUDED.title,
           team_a = EXCLUDED.team_a,
           team_b = EXCLUDED.team_b,
           status = EXCLUDED.status,
           source = 'live_api',
           match_type = COALESCE(EXCLUDED.match_type, matches.match_type),
           status_text = COALESCE(EXCLUDED.status_text, matches.status_text),
           venue = COALESCE(EXCLUDED.venue, matches.venue),
           date_time_gmt = COALESCE(EXCLUDED.date_time_gmt, matches.date_time_gmt),
           score = COALESCE(EXCLUDED.score, matches.score),
           match_started = EXCLUDED.match_started,
           match_ended = EXCLUDED.match_ended,
           updated_at = NOW()`,
        params
      );

      for (const m of toUpsert) {
        const [teamA, teamB] = resolveTeams(m);
        const status = mapStatus(m);
        wsHub.publish({
          type: "match_update",
          matchId: m.id,
          name: m.name,
          status,
          score: m.score ?? [],
          teams: [teamA, teamB],
          venue: m.venue ?? null,
          matchType: m.matchType ?? null,
          dateTimeGMT: parseDateTimeGmt(m),
        });
      }
    }

    logger.info(
      {
        event: "live_sync",
        fetchedCount: allFetched.length,
        keptCount: upserted,
        skippedReasons,
        apiStatus,
        hitsToday,
        hitsLimit,
      },
      "Synced matches from CricAPI"
    );
  } catch (err) {
    logger.error({ event: "live_sync", err }, "Live feed poll failed; skipping cycle");
  }
}

export function startLiveSync(): void {
  if (!isLiveSyncEnabled()) {
    logger.info({ event: "live_sync", enabled: false }, "Live sync disabled");
    return;
  }
  if (pollTimer) return;

  const apiKey = resolveApiKey();
  // Enforce >= 120s interval to stay safely within free-tier 100 hits/day (2 endpoints per cycle).
  const interval = Math.max(
    MIN_POLL_INTERVAL_MS,
    Number(env.LIVE_POLL_INTERVAL_MS) || MIN_POLL_INTERVAL_MS
  );

  logger.info(
    { event: "live_sync", enabled: true, intervalMs: interval, endpoints: ["currentMatches", "matches"] },
    "Live sync enabled"
  );
  // Trigger first sync immediately so real live & upcoming matches appear on startup.
  void pollOnce(apiKey);
  pollTimer = setInterval(() => {
    void pollOnce(apiKey);
  }, interval);
}

export function stopLiveSync(): void {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}
