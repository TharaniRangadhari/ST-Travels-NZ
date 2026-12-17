import { checkFlights } from "@/lib/server/integrations/flight-status";
import { noStore, requireApiAdvisor, route } from "@/lib/server/http";

// POST /api/alerts/check → check upcoming flights now (also runs from the scheduled job).
export const POST = route(async () => {
  await requireApiAdvisor();
  return Response.json({ raised: await checkFlights() }, { headers: noStore });
});
