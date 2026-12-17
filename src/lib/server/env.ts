import "server-only";
import { z } from "zod";

// Every setting the server reads, checked once at start-up. See .env.example.
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_PATH: z.string().default(".data/trip-hub.db"),
  /** 32-byte key (64 hex characters) used to encrypt passport numbers at rest. */
  DATA_ENCRYPTION_KEY: z.string().regex(/^[0-9a-f]{64}$/i).optional(),
  /** Load the demo trips, drafts and test accounts into an empty database. */
  SEED_DEMO_DATA: z.enum(["0", "1"]).optional(),
  /** Public site address, used for sitemap, share links and the CSRF origin check. */
  SITE_URL: z.url().default("http://localhost:3000"),
  /** Set to 1 when behind a proxy that sets X-Forwarded-For (Vercel, nginx). */
  TRUST_PROXY: z.enum(["0", "1"]).default("0"),
  /** Shared secret for /api/cron/* (scheduled jobs). */
  CRON_SECRET: z.string().min(24).optional(),
  // AI
  AI_ENABLED: z.enum(["0", "1"]).default("0"),
  AI_MODEL: z.string().default("claude-opus-5-5"),
  AI_DAILY_REQUEST_LIMIT: z.coerce.number().int().positive().default(500),
  // Integrations (test/mock adapters are used until these are configured)
  PAYMENT_PROVIDER: z.enum(["test"]).default("test"),
  EMAIL_PROVIDER: z.enum(["outbox"]).default("outbox"),
  EMAIL_FROM: z.string().default("TS Trip Hub <no-reply@sttravels.example>"),
  FLIGHT_STATUS_PROVIDER: z.enum(["mock"]).default("mock"),
  // Operations
  /** Release name shown by /api/health, set by the build (e.g. the git commit). */
  APP_VERSION: z.string().default("dev"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).optional(),
  /** Fetch the featured places' details in the background at start-up (production only). */
  WARM_PLACES: z.enum(["0", "1"]).default("1"),
  /** Refuse to start in production while any launch warning applies (set it for the live site). */
  REQUIRE_LAUNCH_READY: z.enum(["0", "1"]).default("0"),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(`Invalid environment settings: ${parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}`);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === "production";

// `next build` loads server modules to collect route config; secrets belong to the running
// server, not the build machine, so the check is skipped during the build phase.
const building = process.env.NEXT_PHASE === "phase-production-build";

if (isProd && !building && !env.DATA_ENCRYPTION_KEY) {
  throw new Error("DATA_ENCRYPTION_KEY must be set in production.");
}

/** Demo data loads by default in development and tests, never in production unless asked. */
export const seedDemo = env.SEED_DEMO_DATA ? env.SEED_DEMO_DATA === "1" : !isProd;

/**
 * Settings that work but are risky in production. Logged once at start-up (see
 * src/instrumentation.ts) so they show up in the host's logs and the smoke test can be read with them.
 */
export function productionWarnings(): string[] {
  if (!isProd) return [];
  const warnings: string[] = [];
  if (!env.CRON_SECRET) warnings.push("CRON_SECRET is not set: reminders, flight checks and data purges will not run.");
  if (seedDemo) warnings.push("SEED_DEMO_DATA=1: demo accounts and trips are loaded into an empty database.");
  if (!env.SITE_URL.startsWith("https://")) warnings.push("SITE_URL is not https: HSTS and secure upgrades are off.");
  if (env.PAYMENT_PROVIDER === "test") warnings.push("PAYMENT_PROVIDER=test: deposits are not charged.");
  if (env.EMAIL_PROVIDER === "outbox") warnings.push("EMAIL_PROVIDER=outbox: emails are stored, not sent.");
  if (env.FLIGHT_STATUS_PROVIDER === "mock") warnings.push("FLIGHT_STATUS_PROVIDER=mock: flight changes are simulated.");
  return warnings;
}
