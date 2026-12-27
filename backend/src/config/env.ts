import "dotenv/config";
import { z } from "zod";
import { logger } from "../utils/logger.js";

const envSchema = z.object({
  PORT: z.string().default("4000"),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().optional(),
  JWT_SECRET: z.string().min(32),
  CORS_ORIGINS: z.string().default("http://localhost:3000"),
  GEMINI_API_KEY: z.string().optional(),
  LLM_MODEL: z.string().default("gemini-3.5-flash-lite"),
  CRICKET_DATA_API_KEY: z.string().optional(),
  ENABLE_LIVE_SYNC: z.string().default("false"),
  LIVE_POLL_INTERVAL_MS: z.string().default("120000"),
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().default("mailto:admin@krickbuzz.local"),
  ENABLE_SIMULATOR: z.string().default("true"),
  SIM_INTERVAL_MS: z.string().default("3000"),
  ADMIN_EMAIL: z.string().email(),
  ADMIN_PASSWORD: z.string().min(8),
  BREVO_API_KEY: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("Krickbuzz Live <onboarding@resend.dev>"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  logger.error({ fieldErrors: parsed.error.flatten().fieldErrors }, "Invalid environment variables");
  process.exit(1);
}

export const env = parsed.data;

export type Env = z.infer<typeof envSchema>;
