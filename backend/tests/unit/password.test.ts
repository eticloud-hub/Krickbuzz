import { describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import { hashPassword, verifyPassword } from "../../src/utils/password.js";

describe("password hashing (argon2id + legacy bcrypt migration)", () => {
  it("hashes new passwords using argon2id and verifies them", async () => {
    const hash = await hashPassword("Str0ngPass!");
    expect(hash.startsWith("$argon2id$")).toBe(true);

    const ok = await verifyPassword("Str0ngPass!", hash);
    expect(ok).toEqual({ valid: true });

    const bad = await verifyPassword("WrongPass!", hash);
    expect(bad).toEqual({ valid: false });
  });

  it("verifies legacy $2b$ bcrypt hashes and returns an upgraded argon2id hash", async () => {
    const legacyHash = await bcrypt.hash("LegacyPass123", 4);
    expect(legacyHash.startsWith("$2")).toBe(true);

    const ok = await verifyPassword("LegacyPass123", legacyHash);
    expect(ok.valid).toBe(true);
    expect(ok.upgradedHash?.startsWith("$argon2id$")).toBe(true);

    if (ok.upgradedHash) {
      const verifyUpgraded = await verifyPassword("LegacyPass123", ok.upgradedHash);
      expect(verifyUpgraded).toEqual({ valid: true });
    }

    const bad = await verifyPassword("WrongPass!", legacyHash);
    expect(bad).toEqual({ valid: false });
  });

  it("returns invalid cleanly for malformed hashes instead of throwing", async () => {
    const result = await verifyPassword("Anything", "not-a-valid-hash");
    expect(result).toEqual({ valid: false });
  });
});
