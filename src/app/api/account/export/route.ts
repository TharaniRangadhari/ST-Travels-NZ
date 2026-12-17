import { noStore, requireApiUser, route } from "@/lib/server/http";
import { exportUserData } from "@/lib/server/repo/users";

// GET /api/account/export → downloads everything we hold about you as JSON (Privacy Act access request).
export const GET = route(async () => {
  const user = await requireApiUser();
  return new Response(JSON.stringify(exportUserData(user.id), null, 2), {
    headers: { ...noStore, "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="ts-trip-hub-my-data.json"' },
  });
});
