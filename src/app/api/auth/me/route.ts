import { getCurrentUser } from "@/lib/server/auth/session";
import { noStore, route } from "@/lib/server/http";

// GET /api/auth/me → { user } or { user: null }. Used by the header to show the account menu.
export const GET = route(async () => Response.json({ user: await getCurrentUser() }, { headers: noStore }));
