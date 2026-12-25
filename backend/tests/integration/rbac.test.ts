import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "../../src/server.js";
import { pool } from "../../src/db/pool.js";
import jwt from "jsonwebtoken";
import { env } from "../../src/config/env.js";

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)("RBAC integration", () => {
  const testEmail = `rbac-${Date.now()}@example.com`;
  let fanToken: string;
  let adminToken: string;

  it("signup strips role and assigns fan", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({
        email: testEmail,
        password: "password123",
        name: "RBAC User",
        role: "admin", // Should be ignored
      });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("fan");

    const dbUser = await pool.query("SELECT role FROM users WHERE email = $1", [testEmail]);
    expect(dbUser.rows[0].role).toBe("fan");

    fanToken = res.body.token;
  });

  it("enforces admin role on sensitive endpoints", async () => {
    // Generate an admin token for testing
    const adminUserRes = await pool.query(
      "INSERT INTO users (email, password_hash, name, role) VALUES ($1, 'hash', 'Admin', 'admin') RETURNING id",
      [`admin-${Date.now()}@example.com`]
    );
    const adminId = adminUserRes.rows[0].id;
    adminToken = jwt.sign(
      { id: adminId, email: "admin@test.com", name: "Admin", role: "admin" },
      env.JWT_SECRET
    );

    const endpoints = [
      { method: "post", url: "/api/matches/demo/simulate" },
      { method: "post", url: "/api/matches/demo/summary/trigger" },
    ];

    for (const { method, url } of endpoints) {
      // 1. Unauthenticated (401)
      const res401 = await (request(app) as any)[method](url).send();
      expect(res401.status).toBe(401);

      // 2. Authenticated as fan (403)
      const res403 = await (request(app) as any)[method](url)
        .set("Authorization", `Bearer ${fanToken}`)
        .send();
      expect(res403.status).toBe(403);

      // 3. Authenticated as admin (200 or 201)
      const resAdmin = await (request(app) as any)[method](url)
        .set("Authorization", `Bearer ${adminToken}`)
        .send();
      expect([200, 201]).toContain(resAdmin.status);
    }
  }, 20000);
});
