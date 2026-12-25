import express from "express";
import cors from "cors";
import compression from "compression";
import { pinoHttp } from "pino-http";
import { createServer } from "http";
import { env } from "./config/env.js";
import authRoutes from "./routes/auth.js";
import matchesRoutes from "./routes/matches.js";
import predictionsRoutes from "./routes/predictions.js";
import simulatorRoutes from "./routes/simulator.js";
import chatRoutes from "./routes/chat.js";
import pushRoutes from "./routes/pushRoutes.js";
import { wsHub } from "./services/ws/wsHub.js";
import { generateInningsSummary } from "./services/ai/aiService.js";
import { env as hubEnv } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { setOnBallCommitted, setOnInningsEnded } from "./services/matchService.js";
import { generateBallCommentary } from "./services/ai/aiService.js";
import { requireAuth, requireRole } from "./middleware/auth.js";

const app = express();

app.use(
  pinoHttp({
    level: process.env.NODE_ENV === "production" ? "info" : "debug",
    redact: [
      "req.headers.authorization",
      "req.headers.cookie",
      "req.body.password",
      "res.headers.authorization",
      "res.headers['set-cookie']",
    ],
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

app.use("/api/auth", authRoutes);
app.use("/api/matches", matchesRoutes);
app.use("/api/matches", predictionsRoutes);
app.use("/api/matches", simulatorRoutes);
app.use("/api/matches", chatRoutes);
app.use("/api/push", pushRoutes);

app.use(errorHandler);

const server = createServer(app);

// WebSocket hub: replays missed balls before pushing live events.
wsHub.attach(server);

// AI hooks: fire-and-forget commentary on every ball; summary on innings end.
setOnBallCommitted((matchId, ball) => {
  void generateBallCommentary(matchId, ball).catch((err) => {
    // eslint-disable-next-line no-console
    console.error("generateBallCommentary failed", err);
  });
});
setOnInningsEnded((matchId, innings) => {
  void generateInningsSummary(matchId, innings).catch((err) => {
    // eslint-disable-next-line no-console
    console.error("generateInningsSummary failed", err);
  });
});

// Startup structured log
const integrationLog = [
  `AI: live=${Boolean(hubEnv.CRICKET_DATA_API_KEY && hubEnv.ENABLE_LIVE_SYNC === "true")}/${hubEnv.ENABLE_LIVE_SYNC}`,
  `Redis: enabled=${Boolean(hubEnv.REDIS_URL)}/${hubEnv.REDIS_URL?.startsWith("rediss") ? "TLS" : "local"}`,
  `LiveAPI: enabled=${Boolean(hubEnv.CRICKET_DATA_API_KEY && hubEnv.ENABLE_LIVE_SYNC === "true")}`,
  `WebPush: enabled=${!!(hubEnv.VAPID_PUBLIC_KEY && hubEnv.VAPID_PRIVATE_KEY)}`,
].join(", ");

if (process.env.NODE_ENV !== "test") {
  console.log(`[${new Date().toISOString()}] Server starting — ${integrationLog}`);
  server.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Server listening on port ${env.PORT}`);
  });
}

// Admin summary trigger: POST /api/matches/:id/summary/trigger
app.post(
  "/api/matches/:id/summary/trigger",
  requireAuth,
  requireRole("admin"),
  async (req: import("express").Request, res: import("express").Response) => {
    const matchId = String(req.params.id);
    const innings = Number(req.query.innings) || 1;
    await generateInningsSummary(matchId, innings);
    res.status(200).json({ matchId, innings });
  }
);

export { app, server };
