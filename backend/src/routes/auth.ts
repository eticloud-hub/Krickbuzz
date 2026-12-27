import crypto from "node:crypto";
import { Router, Response } from "express";
import jwt from "jsonwebtoken";
import { pool } from "../db/pool.js";
import { env } from "../config/env.js";
import {
  signupSchema,
  loginSchema,
  otpRequestSchema,
  otpVerifySchema,
} from "../validators/auth.js";
import { errorHandler, asyncHandler } from "../middleware/errorHandler.js";
import {
  AuthRequest,
  SESSION_COOKIE_NAME,
  getClearSessionCookieOptions,
  getSessionCookieOptions,
} from "../middleware/auth.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { createRateLimiter } from "../middleware/rateLimiter.js";
import { sendOtpEmail } from "../services/emailService.js";
import { logger } from "../utils/logger.js";

const router = Router();

const authRateLimit = createRateLimiter({
  windowMs: 60_000,
  max: 20,
  keyGenerator: (req) => req.ip ?? "anon",
  message: "Too many auth requests",
});

const otpRequestIpLimit = createRateLimiter({
  windowMs: 60_000,
  max: 3,
  keyGenerator: (req) => `otp:ip:${req.ip ?? "anon"}`,
  message: "Too many OTP requests. Please wait a minute before retrying.",
});

const otpRequestEmailLimit = createRateLimiter({
  windowMs: 60_000,
  max: 3,
  keyGenerator: (req) => {
    const email =
      typeof req.body?.email === "string"
        ? req.body.email.trim().toLowerCase()
        : "unknown";
    return `otp:email:${email}`;
  },
  message: "Too many OTP requests for this email. Please wait a minute.",
});

const OTP_TTL_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;

function hashOtp(otp: string): string {
  return crypto.createHash("sha256").update(otp).digest("hex");
}

function hashesMatch(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex, "hex");
  const b = Buffer.from(bHex, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function deriveNameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "Fan";
  const cleaned = local
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "Cricket Fan";
  return cleaned
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ")
    .slice(0, 100);
}

router.post(
  "/signup",
  authRateLimit,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      throw parsed.error;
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
      throw parsed.error;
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

router.post(
  "/otp/request",
  otpRequestIpLimit,
  otpRequestEmailLimit,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const parsed = otpRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      throw parsed.error;
    }

    const { email } = parsed.data;
    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = hashOtp(otp);

    // Invalidate any prior unconsumed OTPs for this email before issuing a new one.
    await pool.query(
      "UPDATE email_otps SET consumed_at = NOW() WHERE email = $1 AND consumed_at IS NULL",
      [email]
    );

    await pool.query(
      `INSERT INTO email_otps (email, otp_hash, expires_at)
       VALUES ($1, $2, NOW() + ($3 || ' minutes')::interval)`,
      [email, otpHash, String(OTP_TTL_MINUTES)]
    );

    try {
      await sendOtpEmail(email, otp);
    } catch (err) {
      logger.error({ event: "otp_email_failed", err }, "Unexpected OTP email failure");
    }

    res.status(200).json({
      sent: true,
      message: "If the email is valid, an OTP has been sent.",
    });
  })
);

router.post(
  "/otp/verify",
  authRateLimit,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const parsed = otpVerifySchema.safeParse(req.body);
    if (!parsed.success) {
      throw parsed.error;
    }

    const { email, otp } = parsed.data;

    const otpResult = await pool.query(
      `SELECT id, otp_hash, expires_at, attempts
       FROM email_otps
       WHERE email = $1 AND consumed_at IS NULL
       ORDER BY created_at DESC
       LIMIT 1`,
      [email]
    );

    const row = otpResult.rows[0] as
      | { id: string; otp_hash: string; expires_at: Date | string; attempts: number }
      | undefined;

    if (!row) {
      res.status(401).json({ error: "Invalid OTP" });
      return;
    }

    const expiresAtMs = new Date(row.expires_at).getTime();
    if (Number.isNaN(expiresAtMs) || expiresAtMs <= Date.now()) {
      await pool.query("UPDATE email_otps SET consumed_at = NOW() WHERE id = $1", [row.id]);
      res.status(401).json({ error: "OTP expired. Please request a new code." });
      return;
    }

    const currentAttempts = Number(row.attempts) || 0;
    if (currentAttempts >= MAX_OTP_ATTEMPTS) {
      res.status(429).json({ error: "Too many attempts. Please request a new OTP." });
      return;
    }

    const candidateHash = hashOtp(otp);
    if (!hashesMatch(candidateHash, row.otp_hash)) {
      const nextAttempts = currentAttempts + 1;
      await pool.query("UPDATE email_otps SET attempts = $1 WHERE id = $2", [
        nextAttempts,
        row.id,
      ]);
      if (nextAttempts >= MAX_OTP_ATTEMPTS) {
        res.status(429).json({ error: "Too many attempts. Please request a new OTP." });
        return;
      }
      res.status(401).json({ error: "Invalid OTP" });
      return;
    }

    // Mark OTP consumed atomically (reject concurrent double-use).
    const consumeRes = await pool.query(
      "UPDATE email_otps SET consumed_at = NOW() WHERE id = $1 AND consumed_at IS NULL RETURNING id",
      [row.id]
    );
    if (consumeRes.rows.length === 0) {
      res.status(401).json({ error: "Invalid OTP" });
      return;
    }

    // Find or auto-create user with role strictly set to 'fan'.
    let userRes = await pool.query(
      "SELECT id, email, name, role FROM users WHERE LOWER(email) = $1 LIMIT 1",
      [email]
    );
    let user = userRes.rows[0] as
      | { id: string; email: string; name: string; role: string }
      | undefined;

    if (!user) {
      const placeholderSecret = crypto.randomBytes(32).toString("hex");
      const passwordHash = await hashPassword(placeholderSecret);
      const name = deriveNameFromEmail(email);

      const insertRes = await pool.query(
        `INSERT INTO users (email, password_hash, name, role)
         VALUES ($1, $2, $3, 'fan')
         ON CONFLICT (email) DO NOTHING
         RETURNING id, email, name, role`,
        [email, passwordHash, name]
      );
      if (insertRes.rows.length > 0) {
        user = insertRes.rows[0];
      } else {
        userRes = await pool.query(
          "SELECT id, email, name, role FROM users WHERE LOWER(email) = $1 LIMIT 1",
          [email]
        );
        user = userRes.rows[0];
      }
    }

    if (!user) {
      res.status(500).json({ error: "Unable to complete sign-in" });
      return;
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
