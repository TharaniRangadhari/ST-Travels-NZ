import { connection } from "next/server";
import { get } from "@/lib/server/db";
import { migrations } from "@/lib/server/db/migrations";
import { env } from "@/lib/server/env";
import { errorMessage, logger } from "@/lib/server/log";

// GET /api/health → is the server up and can it use its database?
// For load balancers, uptime monitors, Docker's HEALTHCHECK and the smoke test.
// 200 { status: "ok" } when healthy, 503 { status: "error" } when the database can't be used
// or is missing migrations. Shows nothing private: no settings, counts or personal data.
export async function GET() {
  await connection();
  const started = performance.now();
  const latest = Math.max(...migrations.map((m) => m.id));
  let database: "ok" | "error" = "ok";
  let schema = 0;
  try {
    schema = get<{ v: number }>("SELECT MAX(id) AS v FROM schema_migrations")?.v ?? 0;
    if (schema < latest) database = "error";
  } catch (e) {
    database = "error";
    logger("health").error("Database check failed", { error: errorMessage(e) });
  }
  const ok = database === "ok";
  return Response.json(
    {
      status: ok ? "ok" : "error",
      version: env.APP_VERSION,
      time: new Date().toISOString(),
      checks: { database, schema: `${schema}/${latest}` },
      ms: Math.round(performance.now() - started),
    },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
