import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Role, SessionUser } from "@/lib/types";
import { get, run } from "../db";
import { isProd } from "../env";
import { randomToken, sha256 } from "../crypto";

// Database sessions: the browser holds a random token in an HttpOnly cookie, and the
// database keeps only its SHA-256 hash, so a leaked database cannot be used to log in.
// Signing out deletes the row, which ends the session everywhere at once.

/** The __Host- prefix makes browsers refuse the cookie unless it is Secure, path=/ and host-only. */
export const SESSION_COOKIE = isProd ? "__Host-tth_session" : "tth_session";
const MAX_AGE_S = 60 * 60 * 24 * 14; // 14 days
const RENEW_AFTER_MS = 1000 * 60 * 60 * 24; // slide the expiry at most once a day

export async function createSession(userId: string) {
  const token = randomToken();
  const now = Date.now();
  run(
    "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
    sha256(token),
    userId,
    new Date(now + MAX_AGE_S * 1000).toISOString(),
    new Date(now).toISOString(),
  );
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, { httpOnly: true, secure: isProd, sameSite: "lax", path: "/", maxAge: MAX_AGE_S });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) run("DELETE FROM sessions WHERE token_hash = ?", sha256(token));
  jar.delete(SESSION_COOKIE);
}

export function destroyAllSessions(userId: string) {
  run("DELETE FROM sessions WHERE user_id = ?", userId);
}

/** The signed-in user, or null. Cached for the length of one request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const hash = sha256(token);
  const row = get<{ id: string; email: string; name: string; role: Role; expires_at: string; created_at: string }>(
    "SELECT u.id, u.email, u.name, u.role, s.expires_at, s.created_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?",
    hash,
  );
  if (!row) return null;
  const now = Date.now();
  if (Date.parse(row.expires_at) <= now) {
    run("DELETE FROM sessions WHERE token_hash = ?", hash);
    return null;
  }
  // Sliding expiry: extend active sessions, without writing on every request.
  if (Date.parse(row.expires_at) - now < MAX_AGE_S * 1000 - RENEW_AFTER_MS) {
    run("UPDATE sessions SET expires_at = ? WHERE token_hash = ?", new Date(now + MAX_AGE_S * 1000).toISOString(), hash);
  }
  return { id: row.id, email: row.email, name: row.name, role: row.role };
});

export function purgeExpiredSessions() {
  return run("DELETE FROM sessions WHERE expires_at <= ?", new Date().toISOString()).changes;
}
