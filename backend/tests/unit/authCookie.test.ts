import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";
import type { Request, Response } from "express";

let authMod: typeof import("../../src/middleware/auth.js");
let testSecret: string;

beforeAll(async () => {
  testSecret = "test-jwt-secret-key-at-least-32-chars-long";
  vi.stubEnv("DATABASE_URL", "postgresql://test:test@localhost:5432/test");
  vi.stubEnv("JWT_SECRET", testSecret);
  vi.stubEnv("ADMIN_EMAIL", "admin@test.local");
  vi.stubEnv("ADMIN_PASSWORD", "AdminTest123!");
  authMod = await import("../../src/middleware/auth.js");
});

describe("HttpOnly cookie + Bearer dual auth", () => {
  const originalEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
  });

  it("parses session cookie safely without cookie-parser", () => {
    expect(
      authMod.parseCookieValue(
        `foo=bar; ${authMod.SESSION_COOKIE_NAME}=tok%2E123; baz=qux`,
        authMod.SESSION_COOKIE_NAME
      )
    ).toBe("tok.123");
    expect(authMod.parseCookieValue("other=value", authMod.SESSION_COOKIE_NAME)).toBeNull();
    expect(authMod.parseCookieValue(undefined, authMod.SESSION_COOKIE_NAME)).toBeNull();
  });

  it("prefers Authorization Bearer token and falls back to HttpOnly cookie", () => {
    const reqBoth = {
      headers: {
        authorization: "Bearer bearer-tok",
        cookie: `${authMod.SESSION_COOKIE_NAME}=cookie-tok`,
      },
    } as Request;
    expect(authMod.extractAuthToken(reqBoth)).toBe("bearer-tok");

    const reqCookieOnly = {
      headers: {
        cookie: `${authMod.SESSION_COOKIE_NAME}=cookie-tok`,
      },
    } as Request;
    expect(authMod.extractAuthToken(reqCookieOnly)).toBe("cookie-tok");

    const reqNone = { headers: {} } as Request;
    expect(authMod.extractAuthToken(reqNone)).toBeNull();
  });

  it("sets HttpOnly, SameSite=Lax, and Secure in production", () => {
    process.env.NODE_ENV = "test";
    const devOpts = authMod.getSessionCookieOptions();
    expect(devOpts.httpOnly).toBe(true);
    expect(devOpts.sameSite).toBe("lax");
    expect(devOpts.secure).toBe(false);
    expect(devOpts.path).toBe("/");

    process.env.NODE_ENV = "production";
    const prodOpts = authMod.getSessionCookieOptions();
    expect(prodOpts.httpOnly).toBe(true);
    expect(prodOpts.sameSite).toBe("lax");
    expect(prodOpts.secure).toBe(true);

    const clearOpts = authMod.getClearSessionCookieOptions();
    expect(clearOpts.httpOnly).toBe(true);
    expect(clearOpts.sameSite).toBe("lax");
    expect(clearOpts.secure).toBe(true);
  });

  it("authenticates requireAuth with a valid cookie JWT and rejects missing tokens", () => {
    const payload = { id: "u-1", email: "fan@test.com", name: "Fan", role: "fan" };
    const token = jwt.sign(payload, testSecret, { expiresIn: "1h" });

    const req = {
      headers: { cookie: `${authMod.SESSION_COOKIE_NAME}=${token}` },
    } as import("../../src/middleware/auth.js").AuthRequest;
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    const res = { status, json } as unknown as Response;
    const next = vi.fn();

    authMod.requireAuth(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);
    expect(req.user?.id).toBe("u-1");

    const reqMissing = {
      headers: {},
    } as import("../../src/middleware/auth.js").AuthRequest;
    const nextMissing = vi.fn();
    authMod.requireAuth(reqMissing, res, nextMissing);
    expect(nextMissing).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(401);
  });
});
