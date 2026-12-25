import argon2 from "argon2";
import { compare as bcryptCompare } from "bcryptjs";

/**
 * Hashes a plaintext password using Argon2id (never logs passwords or hashes).
 */
export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, { type: argon2.argon2id });
}

export interface VerifyPasswordResult {
  valid: boolean;
  /** Populated with a fresh Argon2id hash when a legacy bcrypt ($2a$/$2b$) hash matched. */
  upgradedHash?: string;
}

/**
 * Verifies a plaintext password against either an Argon2id hash or a legacy
 * bcrypt ($2a$/$2b$/$2y$) hash. Returns `upgradedHash` when a legacy bcrypt
 * hash matches so callers can transparently upgrade the stored record.
 */
export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<VerifyPasswordResult> {
  if (!storedHash || typeof storedHash !== "string") {
    return { valid: false };
  }

  try {
    if (storedHash.startsWith("$2")) {
      const valid = await bcryptCompare(password, storedHash);
      if (!valid) {
        return { valid: false };
      }
      const upgradedHash = await hashPassword(password);
      return { valid: true, upgradedHash };
    }

    const valid = await argon2.verify(storedHash, password);
    return { valid };
  } catch {
    return { valid: false };
  }
}
