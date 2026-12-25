import { Router, Response } from "express";
import jwt from "jsonwebtoken";
import { pool } from "../db/pool.js";
import { env } from "../config/env.js";
import { signupSchema, loginSchema } from "../validators/auth.js";
import { errorHandler, asyncHandler } from "../middleware/errorHandler.js";
import {
  AuthRequest,
  SESSION_COOKIE_NAME,
  getClearSessionCookieOptions,
  getSessionCookieOptions,
} from "../middleware/auth.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { createRateLimiter } from "../middleware/rateLimiter.js";

const router = Router();

const authRateLimit = createRateLimiter({
  windowMs: 60_000,
  max: 20,
  keyGenerator: (req) => req.ip ?? "anon",
  message: "Too many auth requests",
});

router.post(
  "/signup",
  authRateLimit,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      throw Object.assign(new Error("Validation error"), {
        statusCode: 400,
        cause: parsed.error,
      });
    }

    const { email, password, name } = parsed.data;

    const existing = await pool.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );
    if (existing.rows.length > 0) {
      res.status(409).json({ error: "Email already registered" });
      return;
    }

    const passwordHash = await hashPassword(password);

    const result = await pool.query(
      "INSERT INTO users (email, password_hash, name, role) VALUES ($1, $2, $3, 'fan') RETURNING id, email, name, role",
      [email, passwordHash, name]
    );

    const user = result.rows[0];
    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    res.status(201).json({
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
  })
);

router.post(
  "/login",
  authRateLimit,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw Object.assign(new Error("Validation error"), {
        statusCode: 400,
        cause: parsed.error,
      });
    }

    const { email, password } = parsed.data;

    const result = await pool.query(
      "SELECT id, email, password_hash, name, role FROM users WHERE email = $1",
      [email]
    );
    const user = result.rows[0];

    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    const { valid: passwordValid, upgradedHash } = await verifyPassword(
      password,
      user.password_hash
    );

    if (!passwordValid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }

    if (upgradedHash) {
      await pool.query("UPDATE users SET password_hash = $1 WHERE id = $2", [
        upgradedHash,
        user.id,
      ]);
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.cookie(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
    res.status(200).json({
      token,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
  })
);

router.post("/logout", (_req: AuthRequest, res: Response) => {
  res.clearCookie(SESSION_COOKIE_NAME, getClearSessionCookieOptions());
  res.status(200).json({ ok: true });
});

router.use(errorHandler);

export default router;
