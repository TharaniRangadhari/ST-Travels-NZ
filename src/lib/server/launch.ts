import "server-only";
import { env, productionWarnings } from "./env";
import { logger } from "./log";

/**
 * Logs the start-up launch warnings. On the live site (REQUIRE_LAUNCH_READY=1) any warning stops
 * the release instead, so a site that would take no real deposits or send no real emails can't
 * go live by mistake (I-02). It exits rather than throws: a thrown error leaves the process up
 * but serving nothing, which a host shows as "running"; exit code 1 shows as a failed deploy.
 */
export function checkLaunchSettings(): void {
  const log = logger("server");
  const warnings = productionWarnings();
  if (env.REQUIRE_LAUNCH_READY === "1" && warnings.length) {
    for (const warning of warnings) log.error(`Not ready for launch: ${warning}`);
    log.error(`REQUIRE_LAUNCH_READY=1 but ${warnings.length} launch setting(s) are not ready: stopping.`);
    process.exit(1);
  }
  for (const warning of warnings) log.warn(warning);
}
