// WebSocket load test: opens N connections, subscribes to a match, records live & replayed balls, and measures delivery latency.
// Usage: node tests/load/ws-load-test.mjs [BASE_HTTP] [WS_URL] [N]
import { WebSocket } from "ws";

const HTTP = process.argv[2] || process.env.API_URL || "http://localhost:4000";
const WS_BASE = process.argv[3] || process.env.WS_URL || "ws://localhost:4000/ws";
const N = Number(process.argv[4] || 50);
const MATCH_ID = process.env.MATCH_ID || "demo";
const WAIT_MS = Number(process.env.WAIT_MS || 12000);
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@krickbuzz.local";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@12345";

function buildWsUrl(base, matchId, since = 0) {
  const url = new URL(base);
  if (!url.searchParams.has("matchId")) {
    url.searchParams.set("matchId", matchId);
  }
  if (!url.searchParams.has("since")) {
    url.searchParams.set("since", String(since));
  }
  return url.toString();
}

async function getAdminToken() {
  try {
    const res = await fetch(`${HTTP}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.token || null;
  } catch (err) {
    console.error("Admin login error:", err.message);
    return null;
  }
}

async function main() {
  const targetUrl = buildWsUrl(WS_BASE, MATCH_ID, 0);
  console.log(`Connecting ${N} WebSocket clients to ${targetUrl}`);

  const conns = [];
  let opened = 0;
  let errors = 0;
  let closedUnexpectedly = 0;
  let receivedLive = 0;
  let receivedReplayed = 0;
  let maxSeq = 0;
  const latencies = [];
  let shuttingDown = false;

  for (let i = 0; i < N; i++) {
    const ws = new WebSocket(targetUrl);

    ws.on("open", () => {
      opened++;
    });

    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === "ball") {
          if (msg.replayed) {
            receivedReplayed++;
          } else {
            receivedLive++;
          }
          if (typeof msg.seq === "number" && msg.seq > maxSeq) {
            maxSeq = msg.seq;
          }
          if (!msg.replayed && msg.createdAt) {
            latencies.push(Date.now() - new Date(msg.createdAt).getTime());
          }
        }
      } catch (err) {
        console.error(`[client ${i}] Failed to parse message:`, err.message);
      }
    });

    ws.on("error", (err) => {
      errors++;
      console.error(`[client ${i}] WebSocket error:`, err.message);
    });

    ws.on("close", (code, reason) => {
      if (!shuttingDown && code !== 1000) {
        closedUnexpectedly++;
        console.error(
          `[client ${i}] Unexpected close: code=${code} reason=${reason?.toString() || ""}`
        );
      }
    });

    conns.push(ws);
  }

  await new Promise((r) => setTimeout(r, 2000));
  console.log(`Opened ${opened}/${N} connections (errors: ${errors})`);

  // Trigger a ball via simulator endpoint (best-effort; uses admin token if available).
  const adminToken = await getAdminToken();
  try {
    const headers = adminToken ? { authorization: `Bearer ${adminToken}` } : {};
    const res = await fetch(`${HTTP}/api/matches/${encodeURIComponent(MATCH_ID)}/simulate`, {
      method: "POST",
      headers,
    });
    if (!res.ok) {
      console.log(`simulate trigger returned HTTP ${res.status}`);
    } else {
      console.log("Triggered simulator ball successfully");
    }
  } catch (e) {
    console.error("simulate trigger failed:", e.message);
  }

  // Wait ~12s (default) to capture live simulator balls and reconnect replay.
  console.log(`Waiting ${WAIT_MS}ms to capture live simulator balls...`);
  await new Promise((r) => setTimeout(r, WAIT_MS));

  // Verify reconnect replay with a fresh socket starting from maxSeq - 1 (or 0).
  const replaySince = Math.max(0, maxSeq - 1);
  const replayUrl = buildWsUrl(WS_BASE, MATCH_ID, replaySince);
  let reconnectReplayed = 0;
  await new Promise((resolve) => {
    const probe = new WebSocket(replayUrl);
    const timeout = setTimeout(() => {
      probe.close();
      resolve();
    }, 2000);

    probe.on("message", (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === "ball" && msg.replayed) {
          reconnectReplayed++;
        }
      } catch {
        /* noop */
      }
    });

    probe.on("error", (err) => {
      errors++;
      console.error("[reconnect-probe] WebSocket error:", err.message);
      clearTimeout(timeout);
      resolve();
    });
  });

  console.log(
    `Received ${receivedLive} live ball events and ${receivedReplayed} initial replay events across ${opened}/${N} connections`
  );
  console.log(`Reconnect probe (since=${replaySince}) replayed ${reconnectReplayed} ball(s)`);
  console.log(`Errors: ${errors}, Unexpected closes: ${closedUnexpectedly}`);
  if (latencies.length) {
    const avg = latencies.reduce((a, b) => a + b, 0) / latencies.length;
    console.log(`Avg live delivery latency: ${avg.toFixed(1)}ms`);
  }

  shuttingDown = true;
  conns.forEach((c) => c.close(1000, "load test complete"));
  process.exit(errors > 0 && opened === 0 ? 1 : 0);
}

main().catch((e) => {
  console.error("Load test failed:", e);
  process.exit(1);
});
