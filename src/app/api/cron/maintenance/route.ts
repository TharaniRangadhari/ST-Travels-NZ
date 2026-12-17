import { timingSafeEqual } from "node:crypto";
import { purgeExpiredSessions } from "@/lib/server/auth/session";
import { env } from "@/lib/server/env";
import { checkFlights } from "@/lib/server/integrations/flight-status";
import { ApiError, noStore, route } from "@/lib/server/http";
import { sendDueReminders } from "@/lib/server/repo/reminders";
import { purgePassportNumbers } from "@/lib/server/repo/trips";

// POST /api/cron/maintenance with "Authorization: Bearer <CRON_SECRET>".
// Run hourly by the host's scheduler: checks flights, emails reminders due within 3 days,
// removes expired sessions and deletes full passport numbers 30 days after a trip ends.
function authorised(request: Request) {
  if (!env.CRON_SECRET) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export const POST = route(async (request) => {
  if (!authorised(request)) throw new ApiError(401, "Unauthorised.");
  const result = { alertsRaised: await checkFlights(), remindersEmailed: await sendDueReminders(), sessionsRemoved: purgeExpiredSessions(), passportNumbersRemoved: purgePassportNumbers() };
  return Response.json(result, { headers: noStore });
}, { sameOrigin: false });
