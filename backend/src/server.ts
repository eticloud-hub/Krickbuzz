import "./config/telemetry.js";
import { randomUUID } from "node:crypto";
import express from "express";
import cors from "cors";
import compression from "compression";
import { pinoHttp } from "pino-http";
import { createServer } from "http";
import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";
import authRoutes from "./routes/auth.js";
import matchesRoutes from "./routes/matches.js";
import predictionsRoutes from "./routes/predictions.js";
import simulatorRoutes from "./routes/simulator.js";
import chatRoutes from "./routes/chat.js";
import pushRoutes from "./routes/pushRoutes.js";
import { wsHub } from "./services/ws/wsHub.js";
import { generateInningsSummary } from "./services/ai/aiService.js";
import { startLiveSync, stopLiveSync } from "./services/liveFeed/cricketDataAdapter.js";
import { simulateNextBall } from "./services/simulator/simulatorService.js";
import { env as hubEnv } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { setOnBallCommitted, setOnInningsEnded } from "./services/matchService.js";
import { generateBallCommentary } from "./services/ai/aiService.js";
import { requireAuth, requireRole } from "./middleware/auth.js";
import { inningsQuerySchema, matchIdSchema } from "./validators/common.js";
import {
  getMetricsSnapshot,
  latencyMetricsMiddleware,
} from "./middleware/latencyMetrics.js";

const app = express();

app.use(
  pinoHttp({
    logger,
    genReqId: (req, res) => {
      const existing = req.headers["x-request-id"];
      const requestId =
        typeof existing === "string" && existing.trim()
          ? existing.trim()
          : randomUUID();
      res.setHeader("x-request-id", requestId);
      return requestId;
    },
    customSuccessObject: (req, res, val) => {
      const path = (req.url ?? "").split("?")[0] || "/";
      const matchId =
        (req as express.Request).params?.id !== undefined
          ? String((req as express.Request).params.id)
          : undefined;
      return {
        requestId: req.id,
        method: req.method,
        path,
        statusCode: res.statusCode,
        latencyMs: val.responseTime,
        ...(matchId ? { matchId } : {}),
      };
    },
    customErrorObject: (req, res, _err, val) => {
      const path = (req.url ?? "").split("?")[0] || "/";
      const matchId =
        (req as express.Request).params?.id !== undefined
          ? String((req as express.Request).params.id)
          : undefined;
      return {
        requestId: req.id,
        method: req.method,
        path,
        statusCode: res.statusCode,
        latencyMs: val.responseTime,
        ...(matchId ? { matchId } : {}),
      };
    },
  })
);

const allowedOrigins = env.CORS_ORIGINS.split(",")
  .map((o: string) => o.trim())
  .filter((o: string) => Boolean(o) && o !== "*");

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Not allowed by CORS: ${origin}`));
      }
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(latencyMetricsMiddleware);

// HTTP response compression (Brotli when supported, gzip fallback).
// Skip WebSocket upgrade paths (/ws) and only compress responses over 1 KB.
app.use(
  compression({
    threshold: 1024,
    filter: (req, res) => {
      if (req.path === "/ws" || req.path.startsWith("/ws")) return false;
      if (req.headers.upgrade?.toLowerCase() === "websocket") return false;
      return compression.filter(req, res);
    },
  })
);

app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get(
  "/api/metrics",
  (req, res, next) => {
    if (process.env.NODE_ENV === "production") {
      requireAuth(req, res, () => requireRole("admin")(req, res, next));
      return;
    }
    next();
  },
  (_req, res) => {
    res.status(200).json(getMetricsSnapshot());
  }
);

app.use("/api/auth", authRoutes);
app.use("/api/matches", matchesRoutes);
app.use("/api/matches", predictionsRoutes);
app.use("/api/matches", simulatorRoutes);
app.use("/api/matches", chatRoutes);
app.use("/api/push", pushRoutes);

// Admin summary trigger: POST /api/matches/:id/summary/trigger
app.post(
  "/api/matches/:id/summary/trigger",
  requireAuth,
  requireRole("admin"),
  async (req: express.Request, res: express.Response) => {
    const matchIdParsed = matchIdSchema.safeParse(req.params.id);
    if (!matchIdParsed.success) {
      res.status(400).json({ error: "Invalid match id" });
      return;
    }
    const inningsParsed = inningsQuerySchema.safeParse(req.query.innings);
    if (!inningsParsed.success) {
      res.status(400).json({ error: "Invalid innings parameter" });
      return;
    }
    const matchId = matchIdParsed.data;
    const innings = inningsParsed.data;
    const summary = await generateInningsSummary(matchId, innings, { force: true });
    res.status(200).json({ matchId, innings, provider: summary.provider, summary });
  }
);

app.use(errorHandler);

const server = createServer(app);
// Bound HTTP request/header lifetimes without interrupting upgraded /ws connections.
server.requestTimeout = 15000;
server.headersTimeout = 16000;

// WebSocket hub: replays missed balls before pushing live events.
wsHub.attach(server);

// AI hooks: fire-and-forget commentary on every ball; summary on innings end.
setOnBallCommitted((matchId, ball) => {
  void generateBallCommentary(matchId, ball).catch((err) => {
    logger.error({ err, matchId, seq: ball.seq }, "generateBallCommentary failed");
  });
});
setOnInningsEnded((matchId, innings) => {
  void generateInningsSummary(matchId, innings).catch((err) => {
    logger.error({ err, matchId, innings }, "generateInningsSummary failed");
  });
});

let simTimer: ReturnType<typeof setInterval> | null = null;
let simInFlight = false;

function startDemoSimulator(): void {
  const enabled = String(env.ENABLE_SIMULATOR).toLowerCase() === "true";
  if (!enabled) {
    logger.info({ event: "simulator", enabled: false }, "Demo simulator disabled");
    return;
  }
  if (simTimer) return;
  const intervalMs = Math.max(1000, Number(env.SIM_INTERVAL_MS) || 3000);
  logger.info({ event: "simulator", enabled: true, matchId: "demo", intervalMs }, "Demo simulator started");
  simTimer = setInterval(() => {
    if (simInFlight) return;
    simInFlight = true;
    void simulateNextBall("demo")
      .catch((err) => {
        logger.warn({ event: "simulator_error", matchId: "demo", err }, "Simulator tick failed");
      })
      .finally(() => {
        simInFlight = false;
      });
  }, intervalMs);
}

function stopDemoSimulator(): void {
  if (simTimer) {
    clearInterval(simTimer);
    simTimer = null;
  }
}

if (process.env.NODE_ENV !== "test") {
  logger.info(
    {
      port: env.PORT,
      aiLive: Boolean(hubEnv.GEMINI_API_KEY?.trim()),
      redisEnabled: Boolean(hubEnv.REDIS_URL),
      redisTls: Boolean(hubEnv.REDIS_URL?.startsWith("rediss")),
      liveApiEnabled: Boolean(hubEnv.CRICKET_DATA_API_KEY && hubEnv.ENABLE_LIVE_SYNC === "true"),
      webPushEnabled: Boolean(hubEnv.VAPID_PUBLIC_KEY && hubEnv.VAPID_PRIVATE_KEY),
    },
    "Server starting"
  );
  const port = Number(env.PORT) || 4000;
  server.listen(port, "0.0.0.0", () => {
    logger.info({ port, host: "0.0.0.0" }, "Server listening");
    startLiveSync();
    startDemoSimulator();
  });

  const handleShutdown = (signal: string) => {
    logger.info({ signal }, "Graceful shutdown initiated");
    stopDemoSimulator();
    stopLiveSync();
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.once("SIGINT", () => handleShutdown("SIGINT"));
  process.once("SIGTERM", () => handleShutdown("SIGTERM"));
}

export { app, server };
