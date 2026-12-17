// Fixed-window rate limiter held in memory. Fine for one server process; with several
// instances, swap the store for Redis or the host's rate-limit feature (see docs/SETUP.md).

interface Bucket { count: number; resetAt: number }

const buckets = new Map<string, Bucket>();
let lastSweep = Date.now();

export interface Limit { limit: number; windowMs: number }

export const LIMITS = {
  chat: { limit: 30, windowMs: 60_000 },
  places: { limit: 60, windowMs: 60_000 },
  plan: { limit: 10, windowMs: 60_000 },
  enquiry: { limit: 5, windowMs: 10 * 60_000 },
  login: { limit: 8, windowMs: 15 * 60_000 },
  signup: { limit: 5, windowMs: 60 * 60_000 },
  write: { limit: 60, windowMs: 60_000 },
} satisfies Record<string, Limit>;

export type LimitName = keyof typeof LIMITS;

export interface LimitResult { ok: boolean; remaining: number; retryAfterS: number }

export function hit(key: string, { limit, windowMs }: Limit, now = Date.now()): LimitResult {
  sweep(now);
  let b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    b = { count: 0, resetAt: now + windowMs };
    buckets.set(key, b);
  }
  b.count++;
  return { ok: b.count <= limit, remaining: Math.max(0, limit - b.count), retryAfterS: Math.ceil((b.resetAt - now) / 1000) };
}

/** Forget a key, e.g. after a successful login so the next attempt starts fresh. */
export function reset(key: string) {
  buckets.delete(key);
}

function sweep(now: number) {
  if (now - lastSweep < 60_000) return;
  lastSweep = now;
  for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
}
