import type { Instrumentation } from "next";

// Runs once when the server starts, before it takes requests (Next.js instrumentation hook).
// Checking settings and opening the database here means a bad setting or a failed migration
// stops the release at start-up, where the deploy notices it, not on a client's first click.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { env } = await import("@/lib/server/env");
  const { db } = await import("@/lib/server/db");
  const { logger } = await import("@/lib/server/log");
  const log = logger("server");
  db();
  const { checkLaunchSettings } = await import("@/lib/server/launch");
  checkLaunchSettings();
  log.info("Ready", { version: env.APP_VERSION, env: env.NODE_ENV, ai: env.AI_ENABLED === "1" });

  // Warm the place cache in the background (production only; WARM_PLACES=0 turns it off).
  if (env.NODE_ENV === "production" && env.WARM_PLACES === "1") {
    const [{ warmPlaces }, { nzGeoPlace }, catalog] = await Promise.all([
      import("@/lib/geo"),
      import("@/lib/nz"),
      import("@/lib/server/repo/catalog"),
    ]);
    const places = catalog.listNzPlaces().map(nzGeoPlace).filter((p) => p !== undefined);
    const searches = catalog.listFeaturedDestinations().map((d) => d.search);
    const started = Date.now();
    void warmPlaces(places, searches).then((warmed) =>
      log.info("Place cache warmed", { warmed, of: places.length + searches.length, ms: Date.now() - started }),
    );
  }
}

// Errors thrown while rendering pages (API routes already log through route()). A visitor leaving
// while a streamed section is still loading is not an error: it is logged at debug level only.
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  const { errorMessage, isClientDisconnect, logger } = await import("@/lib/server/log");
  const log = logger("render");
  const where = { path: request.path, method: request.method, route: context.routePath };
  if (isClientDisconnect(error)) {
    log.debug("Visitor left before the page finished streaming", where);
    return;
  }
  const digest = typeof error === "object" && error !== null && "digest" in error ? String(error.digest) : undefined;
  log.error("Render failed", { ...where, digest, error: errorMessage(error) });
};
