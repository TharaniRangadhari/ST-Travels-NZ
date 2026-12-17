import { noStore, requireApiUser, route } from "@/lib/server/http";
import { tripsForUser } from "@/lib/server/repo/trips";

// GET /api/trips → your trips.
export const GET = route(async () => {
  const user = await requireApiUser();
  return Response.json({ trips: tripsForUser(user.id) }, { headers: noStore });
});
