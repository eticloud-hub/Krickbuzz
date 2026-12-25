// Automated compressed PostgreSQL backup script for Krickbuzz Live.
// Usage: DATABASE_URL=postgres://... node scripts/backup-db.mjs
// Optional: BACKUP_DIR (default ./backups), PG_DUMP_BIN (default pg_dump)
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { spawn } from "node:child_process";
import { pipeline } from "node:stream/promises";

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  console.error("Error: DATABASE_URL environment variable is required.");
  process.exit(1);
}

let parsedUrl;
try {
  parsedUrl = new URL(databaseUrl);
  if (parsedUrl.protocol !== "postgres:" && parsedUrl.protocol !== "postgresql:") {
    throw new Error("Unsupported protocol");
  }
} catch {
  console.error("Error: DATABASE_URL must be a valid postgres:// or postgresql:// URL.");
  process.exit(1);
}

const backupDir = path.resolve(process.env.BACKUP_DIR || "backups");
fs.mkdirSync(backupDir, { recursive: true });

const now = new Date();
const pad = (n) => String(n).padStart(2, "0");
const timestamp = [
  now.getUTCFullYear(),
  pad(now.getUTCMonth() + 1),
  pad(now.getUTCDate()),
  "-",
  pad(now.getUTCHours()),
  pad(now.getUTCMinutes()),
  pad(now.getUTCSeconds()),
].join("");

const outFile = path.join(backupDir, `krickbuzz-${timestamp}.sql.gz`);
const pgDumpBin = process.env.PG_DUMP_BIN || "pg_dump";

// Pass connection details via libpq env vars so credentials never appear in argv.
const pgEnv = {
  ...process.env,
  PGHOST: parsedUrl.hostname,
  PGPORT: parsedUrl.port || "5432",
  PGUSER: decodeURIComponent(parsedUrl.username || ""),
  PGPASSWORD: decodeURIComponent(parsedUrl.password || ""),
  PGDATABASE: decodeURIComponent(parsedUrl.pathname.replace(/^\//, "")),
};

const sslMode = parsedUrl.searchParams.get("sslmode");
if (sslMode) {
  pgEnv.PGSSLMODE = sslMode;
}
const channelBinding = parsedUrl.searchParams.get("channel_binding");
if (channelBinding) {
  pgEnv.PGCHANNELBINDING = channelBinding;
}

const child = spawn(
  pgDumpBin,
  ["--no-owner", "--no-acl", "--format=plain"],
  {
    env: pgEnv,
    stdio: ["ignore", "pipe", "pipe"],
  }
);

let stderrBuf = "";
child.stderr.on("data", (chunk) => {
  // Keep stderr concise and avoid dumping any potential secrets.
  if (stderrBuf.length < 2048) {
    stderrBuf += chunk.toString("utf8");
  }
});

const exitPromise = new Promise((resolve, reject) => {
  child.on("error", (err) => reject(err));
  child.on("close", (code) => resolve(code));
});

try {
  const gzip = zlib.createGzip({ level: 9 });
  const writeStream = fs.createWriteStream(outFile);

  const [code] = await Promise.all([
    exitPromise,
    pipeline(child.stdout, gzip, writeStream),
  ]);

  if (code !== 0) {
    throw new Error(
      `pg_dump exited with code ${code}${stderrBuf ? `: ${stderrBuf.trim()}` : ""}`
    );
  }

  const stats = fs.statSync(outFile);
  console.log(`Backup created: ${path.relative(process.cwd(), outFile)} (${stats.size} bytes)`);
} catch (err) {
  // Remove incomplete backup file on failure.
  try {
    if (fs.existsSync(outFile)) fs.unlinkSync(outFile);
  } catch {
    // ignore cleanup errors
  }
  console.error("Backup failed:", err instanceof Error ? err.message : String(err));
  process.exit(1);
}
