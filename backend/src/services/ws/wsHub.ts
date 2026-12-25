import { WebSocketServer, WebSocket } from "ws";
import { createServer } from "http";
import { Redis } from "ioredis";
import { pool } from "../../db/pool.js";
import { logger } from "../../utils/logger.js";
import { withSpan } from "../../config/telemetry.js";

export interface BallEvent {
  type: "ball";
  replayed: boolean;
  matchId: string;
  seq: number;
  innings: number;
  over: number;
  ballInOver: number;
  batter: string;
  bowler: string;
  runsBatter: number;
  runsExtra: number;
  extraType: string;
  isLegal: boolean;
  isWicket: boolean;
  wicketType: string | null;
  commentary: string | null;
  scoreboard: unknown;
  createdAt: string;
}

export interface LeaderboardUpdateEvent {
  type: "leaderboard_update";
  matchId: string;
  innings: number;
  scoredOver: number;
  leaderboard: Array<{
    rank: number;
    userId: string;
    name: string;
    points: number;
    exactHits: number;
  }>;
}

export type WsEvent =
  | BallEvent
  | LeaderboardUpdateEvent
  | { type: "commentary_update"; matchId: string; seq: number; commentary: string }
  | { type: "innings_summary"; matchId: string; innings: number; highlights: string[] }
  | { type: "match_update"; matchId: string; name: string; status: string; score: unknown; teams: string[] }
  | { type: "chat"; matchId: string; id: string; user: { id: string; name: string }; text: string; createdAt: string };

interface SocketInfo {
  ws: WebSocket;
  matchId: string | null;
  live: boolean;
  lastSentSeq: number;
  pendingQueue: WsEvent[];
}

export class WsHub {
  private wss: WebSocketServer | null = null;
  private sockets = new Map<WebSocket, SocketInfo>();
  private redisPublisher: Redis | null = null;
  private redisSubscriber: Redis | null = null;
  private redisEnabled = false;

  attach(server: ReturnType<typeof createServer>): void {
    this.wss = new WebSocketServer({ server, path: "/ws" });

    this.wss.on("connection", (ws, req) => {
      const url = new URL(req.url ?? "", `http://${req.headers.host}`);
      const matchIdRaw = url.searchParams.get("matchId");
      if (matchIdRaw && !/^[A-Za-z0-9_-]{1,128}$/.test(matchIdRaw)) {
        ws.close(1008, "Invalid matchId parameter");
        return;
      }
      const matchId = matchIdRaw || null;
      const sinceRaw = url.searchParams.get("since") ?? "0";
      if (!/^\d+$/.test(sinceRaw)) {
        ws.close(1008, "Invalid since parameter");
        return;
      }
      const since = Number(sinceRaw);
      if (!Number.isSafeInteger(since) || since < 0) {
        ws.close(1008, "Invalid since parameter");
        return;
      }

      const info: SocketInfo = {
        ws,
        matchId,
        live: false,
        lastSentSeq: since,
        pendingQueue: [],
      };
      this.sockets.set(ws, info);
      logger.info(
        { event: "ws_connect", matchId, seq: since },
        "WebSocket client connected"
      );

      ws.on("message", () => {
        // ignore client messages
      });

      ws.on("close", () => {
        this.sockets.delete(ws);
      });

      ws.on("error", () => {
        this.sockets.delete(ws);
      });

      // Start replay; we flush pending after replay below.
      this.replayBalls(info);
    });

    this.setupRedis();
  }

  private setupRedis(): void {
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
      this.redisEnabled = false;
      return;
    }
    this.redisEnabled = true;
    this.redisPublisher = new Redis(redisUrl);
    this.redisSubscriber = new Redis(redisUrl);

    this.redisSubscriber.psubscribe("match:*:events", (err) => {
      if (err) {
        logger.error({ err }, "Redis psubscribe error");
      }
    });

    // Critical: subscriber fan-out to local sockets, NO double-send.
    // When a message arrives from Redis, we deliver to local sockets only.
    this.redisSubscriber.on("message", (channel, message) => {
      try {
        const event: WsEvent = JSON.parse(message);
        this.deliverToMatchSubscribers(event.matchId, event);
      } catch {
        // ignore malformed redis messages
      }
    });
  }

  private async replayBalls(info: SocketInfo): Promise<void> {
    if (!info.matchId) {
      info.live = true;
      this.flushPending(info);
      return;
    }

    await withSpan(
      "wsReplay",
      { "match.id": info.matchId, "ws.since": info.lastSentSeq },
      async (span) => {
    try {
      const result = await pool.query(
        "SELECT id, match_id, seq, innings, over, ball_in_over, batter, bowler, runs_batter, runs_extra, extra_type, is_legal, is_wicket, wicket_type, commentary, created_at FROM balls WHERE match_id = $1 AND seq > $2 ORDER BY seq ASC",
        [info.matchId, info.lastSentSeq]
      );

      for (const row of result.rows) {
        const event: BallEvent = {
          type: "ball",
          replayed: true,
          matchId: row.match_id,
          seq: row.seq,
          innings: row.innings,
          over: row.over,
          ballInOver: row.ball_in_over,
          batter: row.batter,
          bowler: row.bowler,
          runsBatter: row.runs_batter,
          runsExtra: row.runs_extra,
          extraType: row.extra_type,
          isLegal: row.is_legal,
          isWicket: row.is_wicket,
          wicketType: row.wicket_type,
          commentary: row.commentary,
          scoreboard: null,
          createdAt: row.created_at,
        };
        this.send(info.ws, event);
        info.lastSentSeq = row.seq;
      }
      span.setAttribute("ws.replayed_count", result.rows.length);
      if (result.rows.length > 0) {
        logger.info(
          { event: "ws_replay", matchId: info.matchId, seq: info.lastSentSeq, replayedCount: result.rows.length },
          "Replayed missed balls over WebSocket"
        );
      }
    } catch (err) {
      logger.error({ event: "ws_replay", matchId: info.matchId, seq: info.lastSentSeq, err }, "WebSocket replay error");
    }
      }
    );

    info.live = true;
    this.flushPending(info);
  }

  private flushPending(info: SocketInfo): void {
    while (info.pendingQueue.length > 0) {
      const event = info.pendingQueue.shift()!;
      if (event.type === "ball" && "seq" in event && event.seq <= info.lastSentSeq) {
        continue;
      }
      this.send(info.ws, event);
      if ("seq" in event) {
        info.lastSentSeq = event.seq;
      }
    }
  }

  private send(ws: WebSocket, event: WsEvent): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(event));
    }
  }

  /**
   * Publish a WsEvent to Redis only.
   * No local broadcast here — the Redis subscriber callback handles fan-out.
   * This ensures both instances behave identically (no double-send).
   */
  publish(event: WsEvent): void {
    if (this.redisEnabled && this.redisPublisher) {
      this.redisPublisher.publish(
        `match:${event.matchId}:events`,
        JSON.stringify(event)
      );
    } else {
      // Fallback: deliver locally when Redis is not available
      this.deliverToMatchSubscribers(event.matchId, event);
    }
  }

  /**
   * Deliver event to all local sockets matching the matchId.
   * Called from the Redis subscriber callback — never from publish() directly.
   */
  private deliverToMatchSubscribers(matchId: string, event: WsEvent): void {
    for (const [ws, info] of this.sockets) {
      if (info.matchId !== matchId || !info.live) {
        continue;
      }
      if (event.type === "ball" && "seq" in event && event.seq <= info.lastSentSeq) {
        continue;
      }
      this.send(ws, event);
      if ("seq" in event) {
        info.lastSentSeq = event.seq;
      }
    }
  }
}

export const wsHub = new WsHub();