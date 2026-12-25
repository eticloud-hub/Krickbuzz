import pino from "pino";

/**
 * Paths strictly redacted across all structured logs and HTTP request logs.
 */
export const LOG_REDACT_PATHS: string[] = [
  "authorization",
  "*.authorization",
  "req.headers.authorization",
  "res.headers.authorization",
  "cookie",
  "*.cookie",
  "req.headers.cookie",
  "res.headers['set-cookie']",
  "['set-cookie']",
  "password",
  "*.password",
  "req.body.password",
  "passwordHash",
  "*.passwordHash",
  "password_hash",
  "*.password_hash",
  "token",
  "*.token",
  "req.body.token",
  "res.body.token",
  "GEMINI_API_KEY",
  "*.GEMINI_API_KEY",
  "REDIS_URL",
  "*.REDIS_URL",
  "DATABASE_URL",
  "*.DATABASE_URL",
];

export type LogEventName =
  | "ball_emit"
  | "ws_replay"
  | "ws_connect"
  | "chat_blocked"
  | "llm_fallback"
  | "push_sent"
  | "live_sync";

export const logger = pino({
  level:
    process.env.LOG_LEVEL ||
    (process.env.NODE_ENV === "production" ? "info" : "debug"),
  base: { service: "krickbuzz-live-backend" },
  redact: {
    paths: LOG_REDACT_PATHS,
    censor: "[REDACTED]",
  },
  timestamp: pino.stdTimeFunctions.isoTime,
});
