import { Pool } from "pg";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

const isTest = process.env.NODE_ENV === "test";
const queryTimeoutMs = isTest ? 60000 : 15000;

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 20,
  connectionTimeoutMillis: isTest ? 30000 : 15000,
  query_timeout: queryTimeoutMs,
  statement_timeout: queryTimeoutMs,
  idleTimeoutMillis: 30000,
  keepAlive: true,
});

// Prevent unhandled 'error' events from crashing Node when Neon resets an idle TLS connection.
pool.on("error", (err) => {
  logger.warn({ event: "pg_pool_error", err }, "PostgreSQL pool error on idle client");
});

export async function closePool(): Promise<void> {
  await pool.end();
}
