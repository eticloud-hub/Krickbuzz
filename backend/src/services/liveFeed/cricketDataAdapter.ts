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
  status: string;
  venue?: string;
  teams?: string[];
  teamInfo?: Array<{ name: string; shortname?: string }>;
  score?: CricApiScore[];
  matchStarted?: boolean;
  matchEnded?: boolean;
}

interface CricApiResponse {
  status?: string;
  reason?: string;
  data?: {
    total?: number;
    currentMatches?: CricApiMatch[];
  };
}

const PROTECTED_MATCH_IDS = new Set(["demo"]);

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

const CRICAPI_TIMEOUT_MS = 5000;

async function fetchCurrentMatches(apiKey: string): Promise<CricApiMatch[] | null> {
  const url = `https://api.cricapi.com/v1/currentMatches?apikey=${encodeURIComponent(apiKey)}&offset=0`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CRICAPI_TIMEOUT_MS);
  let body: CricApiResponse;
  try {
    const response = await fetch(url, { signal: controller.signal });
    body = (await response.json()) as CricApiResponse;
  } finally {
    clearTimeout(timer);
  }

  if (body.status && body.status !== "success") {
    logger.warn(
      { event: "live_sync", status: body.status, reason: body.reason ?? "unknown" },
      "CricAPI returned non-success status; skipping cycle"
    );
    return null;
  }

  const matches = body.data?.currentMatches ?? [];
  return matches.filter((m) => m.id && !PROTECTED_MATCH_IDS.has(m.id));
}

async function upsertMatch(match: CricApiMatch): Promise<void> {
  const teams =
    match.teams && match.teams.length >= 2
      ? match.teams
      : (match.teamInfo ?? []).map((t) => t.name).slice(0, 2);

  const teamA = teams[0] ?? "Team A";
  const teamB = teams[1] ?? "Team B";
  const status = mapStatus(match);

  await pool.query(
    `INSERT INTO matches (id, title, team_a, team_b, status, source)
     VALUES ($1, $2, $3, $4, $5, 'live_api')
     ON CONFLICT (id) DO UPDATE SET
       title = EXCLUDED.title,
       team_a = EXCLUDED.team_a,
       team_b = EXCLUDED.team_b,
       status = EXCLUDED.status,
       updated_at = NOW()`,
    [match.id, match.name, teamA, teamB, status]
  );

  wsHub.publish({
    type: "match_update",
    matchId: match.id,
    name: match.name,
    status,
    score: match.score ?? [],
    teams: [teamA, teamB],
  });
}

let pollTimer: ReturnType<typeof setInterval> | null = null;

async function pollOnce(apiKey: string): Promise<void> {
  try {
    const matches = await fetchCurrentMatches(apiKey);
    if (matches === null) return;

    const toUpsert = matches.filter((m) => !PROTECTED_MATCH_IDS.has(m.id));
    let upserted = 0;

    if (toUpsert.length > 0) {
      const values: string[] = [];
      const params: unknown[] = [];
      let idx = 1;
      for (const m of toUpsert) {
        const teams =
          m.teams && m.teams.length >= 2
            ? m.teams
            : (m.teamInfo ?? []).map((t) => t.name).slice(0, 2);
        const teamA = teams[0] ?? "Team A";
        const teamB = teams[1] ?? "Team B";
        const status = mapStatus(m);
        values.push(`($${idx}, $${idx + 1}, $${idx + 2}, $${idx + 3}, $${idx + 4}, 'live_api')`);
        params.push(m.id, m.name, teamA, teamB, status);
        idx += 5;
        upserted += 1;
      }

      await pool.query(
        `INSERT INTO matches (id, title, team_a, team_b, status, source)
         VALUES ${values.join(", ")}
         ON CONFLICT (id) DO UPDATE SET
           title = EXCLUDED.title,
           team_a = EXCLUDED.team_a,
           team_b = EXCLUDED.team_b,
           status = EXCLUDED.status,
           updated_at = NOW()`,
        params
      );

      for (const m of toUpsert) {
        const teams =
          m.teams && m.teams.length >= 2
            ? m.teams
            : (m.teamInfo ?? []).map((t) => t.name).slice(0, 2);
        const teamA = teams[0] ?? "Team A";
        const teamB = teams[1] ?? "Team B";
        const status = mapStatus(m);
        wsHub.publish({
          type: "match_update",
          matchId: m.id,
          name: m.name,
          status,
          score: m.score ?? [],
          teams: [teamA, teamB],
        });
      }
    }

    logger.info(
      { event: "live_sync", upserted, total: matches.length },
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
  const interval = Math.max(15000, Number(env.LIVE_POLL_INTERVAL_MS) || 60000);

  logger.info({ event: "live_sync", enabled: true, intervalMs: interval }, "Live sync enabled");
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
