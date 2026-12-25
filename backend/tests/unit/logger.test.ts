import { describe, expect, it } from "vitest";
import pino from "pino";
import { Writable } from "node:stream";
import { LOG_REDACT_PATHS } from "../../src/utils/logger.js";

describe("structured Pino logger redaction", () => {
  it("redacts every sensitive field across top-level and nested objects", () => {
    let output = "";
    const stream = new Writable({
      write(chunk, _enc, cb) {
        output += chunk.toString();
        cb();
      },
    });

    const testLogger = pino(
      { redact: { paths: LOG_REDACT_PATHS, censor: "[REDACTED]" } },
      stream
    );

    testLogger.info(
      {
        event: "ball_emit",
        matchId: "demo",
        seq: 1,
        authorization: "Bearer secret-jwt",
        cookie: "kb_session=secret-cookie",
        password: "secret-password",
        passwordHash: "$argon2id$secret",
        token: "secret-token",
        GEMINI_API_KEY: "AIza-secret",
        REDIS_URL: "rediss://default:secret@host",
        DATABASE_URL: "postgresql://user:secret@host/db",
        req: {
          headers: {
            authorization: "Bearer header-jwt",
            cookie: "kb_session=header-cookie",
          },
          body: { password: "body-password" },
        },
        res: {
          headers: { "set-cookie": "kb_session=set-cookie-secret" },
        },
      },
      "redaction test"
    );

    const parsed = JSON.parse(output) as Record<string, unknown>;
    expect(parsed.event).toBe("ball_emit");
    expect(parsed.matchId).toBe("demo");
    expect(parsed.seq).toBe(1);

    for (const secretValue of [
      "secret-jwt",
      "secret-cookie",
      "secret-password",
      "$argon2id$secret",
      "secret-token",
      "AIza-secret",
      "rediss://default:secret@host",
      "postgresql://user:secret@host/db",
      "header-jwt",
      "header-cookie",
      "body-password",
      "set-cookie-secret",
    ]) {
      expect(output).not.toContain(secretValue);
    }
  });
});
