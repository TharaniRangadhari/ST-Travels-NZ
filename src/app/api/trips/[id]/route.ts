import { noStore, notFound, requireApiUser, route } from "@/lib/server/http";
import { canViewTrip, getTrip } from "@/lib/server/repo/trips";

type Ctx = { params: Promise<{ id: string }> };

// GET /api/trips/TRP-1042 → one trip. 404 (not 403) for other people's trips, so ids can't be probed.
export const GET = route<Ctx>(async (_request, { params }) => {
  const user = await requireApiUser();
  const trip = getTrip((await params).id);
  if (!trip || !canViewTrip(user, trip)) throw notFound("Trip not found.");
  return Response.json({ trip }, { headers: noStore });
});
