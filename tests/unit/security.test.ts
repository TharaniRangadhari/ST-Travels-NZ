import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/server/auth/password";
import { decrypt, encrypt, sha256 } from "@/lib/server/crypto";
import { hit, reset } from "@/lib/server/rate-limit";

describe("passwords", () => {
  it("verifies the right password and rejects others", async () => {
    const stored = await hashPassword("correct horse 1");
    expect(stored).toMatch(/^scrypt\$/);
    expect(await verifyPassword("correct horse 1", stored)).toBe(true);
    expect(await verifyPassword("wrong horse 1", stored)).toBe(false);
    expect(await verifyPassword("anything", "garbage")).toBe(false);
  });

  it("salts each hash", async () => {
    expect(await hashPassword("same-pass-1")).not.toBe(await hashPassword("same-pass-1"));
  });
});

describe("[TC-040] encryption", () => {
  it("round-trips and uses a fresh IV each time", () => {
    const a = encrypt("TEST00112");
    expect(decrypt(a)).toBe("TEST00112");
    expect(encrypt("TEST00112")).not.toBe(a);
    expect(a).not.toContain("TEST00112");
  });

  it("detects tampering", () => {
    const parts = encrypt("TEST00112").split(".");
    parts[3] = Buffer.from("TEST99999").toString("base64url");
    expect(() => decrypt(parts.join("."))).toThrow();
  });

  it("hashes tokens", () => {
    expect(sha256("abc")).toHaveLength(64);
  });
});

describe("[TC-199] rate limiting", () => {
  it("blocks after the limit and resets after the window", () => {
    const limit = { limit: 2, windowMs: 1000 };
    const t = 1_000_000;
    expect(hit("k", limit, t).ok).toBe(true);
    expect(hit("k", limit, t).ok).toBe(true);
    const blocked = hit("k", limit, t + 10);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterS).toBe(1);
    expect(hit("k", limit, t + 1000).ok).toBe(true);
    reset("k");
    expect(hit("k", limit, t + 1001).remaining).toBe(1);
  });
});

describe("client address for rate limits (defect D-01)", () => {
  const req = (headers: Record<string, string>) => new Request("http://localhost/api/chat", { headers });

  it("ignores forwarding headers unless the app is behind a proxy we run", async () => {
    const { env } = await import("@/lib/server/env");
    const { clientIp } = await import("@/lib/server/http");
    const before = env.TRUST_PROXY;
    try {
      (env as { TRUST_PROXY?: string }).TRUST_PROXY = undefined;
      expect(clientIp(req({ "x-real-ip": "1.2.3.4" }))).toBe("direct");
      expect(clientIp(req({ "x-forwarded-for": "5.6.7.8" }))).toBe("direct");
      (env as { TRUST_PROXY?: string }).TRUST_PROXY = "1";
      expect(clientIp(req({ "x-forwarded-for": "5.6.7.8, 10.0.0.1" }))).toBe("5.6.7.8");
    } finally {
      (env as { TRUST_PROXY?: string }).TRUST_PROXY = before;
    }
  });
});
