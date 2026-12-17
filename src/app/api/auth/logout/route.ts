import { destroySession } from "@/lib/server/auth/session";
import { noStore, route } from "@/lib/server/http";

// POST /api/auth/logout → ends this session.
export const POST = route(async () => {
  await destroySession();
  return Response.json({ ok: true }, { headers: noStore });
});
