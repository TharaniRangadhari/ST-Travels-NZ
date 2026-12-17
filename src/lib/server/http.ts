import "server-only";
import type { z } from "zod";
import type { SessionUser } from "@/lib/types";
import { fieldErrors } from "@/lib/validation";
import { getCurrentUser } from "./auth/session";
import { env } from "./env";
import { errorMessage, logger } from "./log";
import { hit, LIMITS, type LimitName } from "./rate-limit";

// Shared plumbing for every API route: one error shape, same-origin checks on writes,
// a body size cap, schema validation, rate limits and sign-in checks.

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>, public headers?: HeadersInit) {
    super(message);
  }
}

export const notFound = (what = "Not found") => new ApiError(404, what);

const MAX_BODY_BYTES = 64 * 1024;

/**
 * The visitor's IP address, for rate limits. Forwarding headers are only believed behind a
 * proxy we run (TRUST_PROXY=1): otherwise anyone could send a made-up address per request
 * and never be limited. Without a proxy every request shares one key, which errs on the safe side.
 */
export function clientIp(request: Request): string {
  if (env.TRUST_PROXY !== "1") return "direct";
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function rateLimit(request: Request, name: LimitName, extraKey = "") {
  const r = hit(`${name}:${clientIp(request)}:${extraKey}`, LIMITS[name]);
  if (!r.ok) throw new ApiError(429, "Too many requests. Please wait a moment and try again.", undefined, { "Retry-After": String(r.retryAfterS) });
}

/**
 * CSRF protection for cookie-authenticated writes: the browser always sends Origin on
 * POST/PATCH/PUT/DELETE, so reject any write that does not come from this site.
 * SameSite=Lax cookies are the second layer.
 */
export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) throw new ApiError(403, "Missing Origin header.");
  const allowed = new Set([new URL(env.SITE_URL).origin, new URL(request.url).origin]);
  const host = request.headers.get("host");
  if (host) allowed.add(`${new URL(request.url).protocol}//${host}`);
  if (!allowed.has(origin)) throw new ApiError(403, "Cross-site request blocked.");
}

export async function readJson<S extends z.ZodType>(request: Request, schema: S): Promise<z.output<S>> {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new ApiError(415, "Send JSON.");
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new ApiError(413, "Request is too large.");
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ApiError(400, "That isn't valid JSON.");
  }
  const parsed = schema.safeParse(data);
  if (!parsed.success) throw new ApiError(422, "Please check the highlighted fields.", fieldErrors(parsed.error));
  return parsed.data;
}

export async function requireApiUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "Please sign in.");
  return user;
}

export async function requireApiAdvisor(): Promise<SessionUser> {
  const user = await requireApiUser();
  if (user.role !== "advisor") throw new ApiError(403, "Advisors only.");
  return user;
}

type Handler<C> = (request: Request, ctx: C) => Promise<Response> | Response;

/**
 * Wraps a route handler: same-origin check on writes, and errors turned into JSON.
 * Pass { sameOrigin: false } only for server-to-server endpoints that use their own secret.
 */
export function route<C = unknown>(handler: Handler<C>, opts: { sameOrigin?: boolean } = {}): Handler<C> {
  return async (request, ctx) => {
    try {
      if (opts.sameOrigin !== false && !["GET", "HEAD", "OPTIONS"].includes(request.method)) assertSameOrigin(request);
      return await handler(request, ctx);
    } catch (e) {
      if (e instanceof ApiError) {
        return Response.json({ error: e.message, fields: e.fields }, { status: e.status, headers: e.headers });
      }
      // Log the error without request bodies, which may hold personal details. The reference
      // links what the visitor sees to the log line, so support can find it.
      const reference = crypto.randomUUID().slice(0, 8);
      logger("api").error("Request failed", { method: request.method, path: new URL(request.url).pathname, reference, error: errorMessage(e) });
      return Response.json({ error: `Something went wrong on our side. Please try again (reference ${reference}).`, reference }, { status: 500 });
    }
  };
}

export const noStore = { "Cache-Control": "no-store" };
