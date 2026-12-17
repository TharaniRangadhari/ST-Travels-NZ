import { z } from "zod";
import { destroyAllSessions, destroySession } from "@/lib/server/auth/session";
import { ApiError, noStore, readJson, requireApiUser, route } from "@/lib/server/http";
import { audit } from "@/lib/server/repo/audit";
import { deleteClient, updateName } from "@/lib/server/repo/users";

// PATCH /api/account { name } → update your name.
export const PATCH = route(async (request) => {
  const user = await requireApiUser();
  const { name } = await readJson(request, z.object({ name: z.string().trim().min(2, { error: "Add your name." }).max(100) }));
  updateName(user.id, name);
  return Response.json({ ok: true }, { headers: noStore });
});

// DELETE /api/account → delete your account (Privacy Act 2020, principle 7 / deletion on request).
export const DELETE = route(async () => {
  const user = await requireApiUser();
  if (user.role !== "client") throw new ApiError(403, "Staff accounts are closed by an administrator.");
  const result = deleteClient(user.id);
  if (!result.deleted) throw new ApiError(409, result.reason!);
  audit("System", "Deleted a client account on request", "user", user.id);
  destroyAllSessions(user.id);
  await destroySession();
  return Response.json({ ok: true }, { headers: noStore });
});
