import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { app } from "../../src/server.js";
import { pool } from "../../src/db/pool.js";
import { env } from "../../src/config/env.js";
import { recordBall } from "../../src/services/matchService.js";
import { SESSION_COOKIE_NAME } from "../../src/middleware/auth.js";

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("API contract integration suite", () => {
  const suffix = Date.now();
  const matchId = `it-${suffix}`;
  const fanEmail = `fan-${suffix}@test.local`;
  const fanPassword = "StrongPassword123!";
  const chatFanEmail = `chatfan-${suffix}@test.local`;
  const adminEmail = `admin-${suffix}@test.local`;
  const createdEmails = [fanEmail, chatFanEmail, adminEmail];

  let fanToken = "";
  let fanCookie = "";
  let chatFanToken = "";
  let adminToken = "";

  beforeAll(async () => {
    await pool.query(
      `INSERT INTO matches (id, title, team_a, team_b, status, current_innings, current_seq)
       VALUES ($1, 'Integration Test Match', 'India', 'Australia', 'live', 1, 0)`,
      [matchId]
    );

    const adminRes = await pool.query(
      `INSERT INTO users (email, password_hash, name, role)
       VALUES ($1, '$argon2id$placeholder', 'IT Admin', 'admin')
       RETURNING id`,
      [adminEmail]
    );
    adminToken = jwt.sign(
      { id: adminRes.rows[0].id, email: adminEmail, name: "IT Admin", role: "admin" },
      env.JWT_SECRET,
      { expiresIn: "1h" }
    );
  });

  afterAll(async () => {
    await pool.query("DELETE FROM matches WHERE id = $1", [matchId]);
    await pool.query("DELETE FROM users WHERE email = ANY($1::text[])", [createdEmails]);
  });

  describe("Auth (signup, duplicate 409, login 200/401, Bearer & HttpOnly cookie)", () => {
    it("ignores role: 'admin' on signup, stores 'fan', returns token + HttpOnly cookie", async () => {
      const res = await request(app)
        .post("/api/auth/signup")
        .send({ email: fanEmail, password: fanPassword, name: "Fan User", role: "admin" });

      expect(res.status).toBe(201);
      expect(typeof res.body.token).toBe("string");
      expect(res.body.user.role).toBe("fan");

      const setCookie = res.headers["set-cookie"] as unknown as string[] | undefined;
      expect(Array.isArray(setCookie)).toBe(true);
      const sessionCookie = setCookie!.find((c) => c.startsWith(`${SESSION_COOKIE_NAME}=`));
      expect(sessionCookie).toBeDefined();
      expect(sessionCookie).toMatch(/HttpOnly/i);
      expect(sessionCookie).toMatch(/SameSite=Lax/i);

      fanToken = res.body.token;
      fanCookie = sessionCookie!.split(";")[0]!;

      const dbRow = await pool.query("SELECT role FROM users WHERE email = $1", [fanEmail]);
      expect(dbRow.rows[0]?.role).toBe("fan");
    });

    it("returns 409 on duplicate email signup", async () => {
      const res = await request(app)
        .post("/api/auth/signup")
        .send({ email: fanEmail, password: fanPassword, name: "Dup User" });

      expect(res.status).toBe(409);
    });

    it("returns 200 on valid login and 401 on wrong password", async () => {
      const bad = await request(app)
        .post("/api/auth/login")
        .send({ email: fanEmail, password: "WrongPassword!" });
      expect(bad.status).toBe(401);

      const ok = await request(app)
        .post("/api/auth/login")
        .send({ email: fanEmail, password: fanPassword });
      expect(ok.status).toBe(200);
      expect(typeof ok.body.token).toBe("string");
      expect(ok.body.user.email).toBe(fanEmail);
    });

    it("accepts both Bearer header and HttpOnly cookie auth, and logout clears cookie", async () => {
      const bearerRes = await request(app)
        .post(`/api/matches/${matchId}/ask`)
        .set("Authorization", `Bearer ${fanToken}`)
        .send({ question: "What is the score?" });
      expect(bearerRes.status).toBe(200);

      const cookieRes = await request(app)
        .post(`/api/matches/${matchId}/ask`)
        .set("Cookie", [fanCookie])
        .send({ question: "What is the score?" });
      expect(cookieRes.status).toBe(200);

      const logoutRes = await request(app).post("/api/auth/logout");
      expect(logoutRes.status).toBe(200);
      const cleared = (logoutRes.headers["set-cookie"] as unknown as string[] | undefined) ?? [];
      expect(cleared.some((c) => c.startsWith(`${SESSION_COOKIE_NAME}=;`))).toBe(true);
    });
  });

  describe("RBAC (401 unauthenticated, 403 fan, 201/200 admin)", () => {
    it("enforces auth and admin role on /simulate and /summary/trigger", async () => {
      const unauthSim = await request(app).post(`/api/matches/${matchId}/simulate`);
      expect(unauthSim.status).toBe(401);

      const unauthSum = await request(app).post(`/api/matches/${matchId}/summary/trigger`);
      expect(unauthSum.status).toBe(401);

      const fanSim = await request(app)
        .post(`/api/matches/${matchId}/simulate`)
        .set("Authorization", `Bearer ${fanToken}`);
      expect(fanSim.status).toBe(403);

      const fanSum = await request(app)
        .post(`/api/matches/${matchId}/summary/trigger`)
        .set("Authorization", `Bearer ${fanToken}`);
      expect(fanSum.status).toBe(403);

      const adminSim = await request(app)
        .post(`/api/matches/${matchId}/simulate`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(adminSim.status).toBe(201);
      expect(adminSim.body.ball).toBeDefined();

      const adminSum = await request(app)
        .post(`/api/matches/${matchId}/summary/trigger?innings=1`)
        .set("Authorization", `Bearer ${adminToken}`);
      expect(adminSum.status).toBe(200);
    }, 20000);
  });

  describe("Feed (matches list + strictly ascending balls + since validation)", () => {
    it("lists matches and returns strictly ascending seq for balls", async () => {
      await recordBall(matchId, {
        innings: 1,
        batter: "V. Kohli",
        bowler: "M. Starc",
        runsBatter: 4,
        runsExtra: 0,
        extraType: "none",
        isWicket: false,
        wicketType: null,
        commentary: null,
      });

      const matchesRes = await request(app).get("/api/matches");
      expect(matchesRes.status).toBe(200);
      expect(Array.isArray(matchesRes.body.matches)).toBe(true);

      const ballsRes = await request(app).get(`/api/matches/${matchId}/balls?since=0`);
      expect(ballsRes.status).toBe(200);
      const balls = ballsRes.body.balls as Array<{ seq: number }>;
      expect(balls.length).toBeGreaterThanOrEqual(2);
      for (let i = 1; i < balls.length; i++) {
        expect(balls[i]!.seq).toBeGreaterThan(balls[i - 1]!.seq);
      }

      const invalidNeg = await request(app).get("/api/matches/demo/balls?since=-1");
      expect(invalidNeg.status).toBe(400);

      const invalidText = await request(app).get("/api/matches/demo/balls?since=abc");
      expect(invalidText.status).toBe(400);
    });
  });

  describe("Predictions (201 future, 409 dup, 409 started, 10x race)", () => {
    it("accepts future over once, rejects duplicate and started over with 409", async () => {
      const first = await request(app)
        .post(`/api/matches/${matchId}/predictions`)
        .set("Authorization", `Bearer ${fanToken}`)
        .send({ innings: 1, over: 5, bucket: "6-10" });
      expect(first.status).toBe(201);

      const dup = await request(app)
        .post(`/api/matches/${matchId}/predictions`)
        .set("Authorization", `Bearer ${fanToken}`)
        .send({ innings: 1, over: 5, bucket: "0-5" });
      expect(dup.status).toBe(409);

      // Over 1 already has balls recorded above.
      const started = await request(app)
        .post(`/api/matches/${matchId}/predictions`)
        .set("Authorization", `Bearer ${fanToken}`)
        .send({ innings: 1, over: 1, bucket: "11+" });
      expect(started.status).toBe(409);
    });

    it("serializes 10 parallel prediction requests into exactly 1x 201 and 9x 409", async () => {
      const responses = await Promise.all(
        Array.from({ length: 10 }, () =>
          request(app)
            .post(`/api/matches/${matchId}/predictions`)
            .set("Authorization", `Bearer ${fanToken}`)
            .send({ innings: 1, over: 6, bucket: "6-10" })
        )
      );

      const statuses = responses.map((r) => r.status);
      expect(statuses.filter((s) => s === 201).length).toBe(1);
      expect(statuses.filter((s) => s === 409).length).toBe(9);
    }, 20000);
  });

  describe("Chat (201 clean, 422 moderation not saved, 429 on 6th in 10s)", () => {
    it("saves clean message, blocks abusive (422, not saved), and rate limits 6th msg (429)", async () => {
      const signupRes = await request(app)
        .post("/api/auth/signup")
        .send({ email: chatFanEmail, password: fanPassword, name: "Chat Fan" });
      expect(signupRes.status).toBe(201);
      chatFanToken = signupRes.body.token;

      // 1. Clean message -> 201
      const clean = await request(app)
        .post(`/api/matches/${matchId}/chat`)
        .set("Authorization", `Bearer ${chatFanToken}`)
        .send({ text: "What a shot!" });
      expect(clean.status).toBe(201);

      // 2. Abusive message -> 422 and NOT persisted
      const abusiveText = "You are a total bastard!";
      const blocked = await request(app)
        .post(`/api/matches/${matchId}/chat`)
        .set("Authorization", `Bearer ${chatFanToken}`)
        .send({ text: abusiveText });
      expect(blocked.status).toBe(422);

      const savedBad = await pool.query(
        "SELECT id FROM chat_messages WHERE match_id = $1 AND text = $2",
        [matchId, abusiveText]
      );
      expect(savedBad.rows.length).toBe(0);

      // 3. Fill remaining quota (messages 3..5 allowed, 6th within 10s -> 429)
      for (let i = 0; i < 3; i++) {
        const res = await request(app)
          .post(`/api/matches/${matchId}/chat`)
          .set("Authorization", `Bearer ${chatFanToken}`)
          .send({ text: `Cheer ${i + 1}!` });
        expect([201, 429]).toContain(res.status);
      }

      const sixth = await request(app)
        .post(`/api/matches/${matchId}/chat`)
        .set("Authorization", `Bearer ${chatFanToken}`)
        .send({ text: "One more message" });
      expect(sixth.status).toBe(429);
    }, 20000);
  });

  describe("Ask (grounded answer + off-topic refusal)", () => {
    it("returns 200 with answer + grounded flag and refuses off-topic questions", async () => {
      const scoreRes = await request(app)
        .post(`/api/matches/${matchId}/ask`)
        .set("Authorization", `Bearer ${fanToken}`)
        .send({ question: "What is the current score?" });
      expect(scoreRes.status).toBe(200);
      expect(typeof scoreRes.body.answer).toBe("string");
      expect(typeof scoreRes.body.grounded).toBe("boolean");
      expect(scoreRes.body.grounded).toBe(true);

      const offTopic = await request(app)
        .post(`/api/matches/${matchId}/ask`)
        .set("Authorization", `Bearer ${fanToken}`)
        .send({ question: "What will the weather be like next week?" });
      expect(offTopic.status).toBe(200);
      expect(typeof offTopic.body.answer).toBe("string");
      expect(offTopic.body.grounded).toBe(false);
    }, 20000);
  });
});
