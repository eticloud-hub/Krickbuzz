import { readFileSync } from "fs";
import { pool } from "./pool.js";

async function main(): Promise<void> {
  const sql1 = readFileSync(
    new URL("./migrations/001_init.sql", import.meta.url),
    "utf8"
  );
  await pool.query(sql1);
  console.log("Migration 001_init applied successfully");

  const sql2 = readFileSync(
    new URL("./migrations/002_push_and_live.sql", import.meta.url),
    "utf8"
  );
  await pool.query(sql2);
  console.log("Migration 002_push_and_live applied successfully");

  await pool.end();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
