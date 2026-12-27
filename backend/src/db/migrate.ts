import { readFileSync } from "fs";
import { pool } from "./pool.js";
import { logger } from "../utils/logger.js";

async function main(): Promise<void> {
  const sql1 = readFileSync(
    new URL("./migrations/001_init.sql", import.meta.url),
    "utf8"
  );
  await pool.query(sql1);
  logger.info("Migration 001_init applied successfully");

  const sql2 = readFileSync(
    new URL("./migrations/002_push_and_live.sql", import.meta.url),
    "utf8"
  );
  await pool.query(sql2);
  logger.info("Migration 002_push_and_live applied successfully");

  const sql3 = readFileSync(
    new URL("./migrations/003_live_match_metadata.sql", import.meta.url),
    "utf8"
  );
  await pool.query(sql3);
  logger.info("Migration 003_live_match_metadata applied successfully");

  const sql3Otp = readFileSync(
    new URL("./migrations/003_email_otps.sql", import.meta.url),
    "utf8"
  );
  await pool.query(sql3Otp);
  logger.info("Migration 003_email_otps applied successfully");

  await pool.end();
}

main().catch((err) => {
  logger.error({ err }, "Migration failed");
  process.exit(1);
});
