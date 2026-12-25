// Smoke test: end-to-end flow against a running backend.
// Usage: node scripts/smoke-test.mjs [BASE_URL]   (default process.env.API_URL || http://localhost:4000)
import http from "node:http";

const BASE = process.argv[2] || process.env.API_URL || "http://localhost:4000";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@krickbuzz.local";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin@12345";

function request(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE + path);
    const data = body ? JSON.stringify(body) : null;
    const req = http.request(
      url,
      {
        method,
        headers: {
          "content-type": "application/json",
          ...(token ? { authorization: `Bearer ${token}` } : {}),
          ...(data ? { "content-length": Buffer.byteLength(data) } : {}),
        },
      },
      (res) => {
        let raw = "";
        res.on("data", (c) => (raw += c));
        res.on("end", () => {
          let json = null;
          try { json = JSON.parse(raw); } catch { /* noop */ }
          resolve({ status: res.statusCode, body: json, raw });
        });
      }
    );
    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

let passed = 0;
let failed = 0;
function check(name, ok, detail) {
  if (ok) { passed++; console.log(`  OK   ${name}`); }
  else { failed++; console.log(`  FAIL ${name}${detail ? " -> " + detail : ""}`); }
}

async function main() {
  console.log(`Smoke testing ${BASE}`);
  const health = await request("GET", "/api/health");
  check("health", health.status === 200 && health.body?.status === "ok", JSON.stringify(health.body));

  const fan = await request("POST", "/api/auth/signup", { email: `fan_${Date.now()}@test.com`, password: "password123", name: "Fan", role: "fan" });
  check("fan signup", fan.status === 201, JSON.stringify(fan.body));
  const fanToken = fan.body?.token;

  const admin = await request("POST", "/api/auth/login", { email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  check("admin login", admin.status === 200, JSON.stringify(admin.body));
  const adminToken = admin.body?.token;

  const matchId = "demo";

  const sim = await request("POST", `/api/matches/${matchId}/simulate`, {}, adminToken);
  check("simulate ball", sim.status === 201, JSON.stringify(sim.body));

  // Pick an unstarted future over so the prediction always lands in an over
  // that hasn't been played yet, regardless of how far the simulator progressed.
  const ballsRes = await request("GET", `/api/matches/${matchId}/balls?since=0`);
  const balls = Array.isArray(ballsRes.body?.balls) ? ballsRes.body.balls : [];
  let predInnings = 1;
  let predOver = 20;
  if (balls.length > 0) {
    const currentInnings = balls[balls.length - 1]?.innings ?? 1;
    const inInnings = balls.filter((b) => (b.innings ?? 1) === currentInnings);
    const maxOver = inInnings.reduce((m, b) => Math.max(m, b.over ?? 0), 0);
    predInnings = currentInnings;
    predOver = maxOver + 2;
  }
  console.log(`  prediction target: innings=${predInnings} over=${predOver}`);

  const pred = await request("POST", `/api/matches/${matchId}/predictions`, { innings: predInnings, over: predOver, bucket: "0-5" }, fanToken);
  check("place prediction", pred.status === 201, JSON.stringify(pred.body));

  const chat = await request("POST", `/api/matches/${matchId}/chat`, { text: "Great ball!" }, fanToken);
  check("chat", chat.status === 201, JSON.stringify(chat.body));

  const ask = await request("POST", `/api/matches/${matchId}/ask`, { question: "What is the score?" }, fanToken);
  check("ask", ask.status === 200, JSON.stringify(ask.body));

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
