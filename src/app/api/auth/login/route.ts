import { loginSchema } from "@/lib/validation";
import { DUMMY_HASH, verifyPassword } from "@/lib/server/auth/password";
import { createSession } from "@/lib/server/auth/session";
import { ApiError, clientIp, noStore, rateLimit, readJson, route } from "@/lib/server/http";
import { reset } from "@/lib/server/rate-limit";
import { findUserByEmail } from "@/lib/server/repo/users";

// POST /api/auth/login { email, password } → sets the session cookie.
export const POST = route(async (request) => {
  rateLimit(request, "login");
  const { email, password } = await readJson(request, loginSchema);
  const user = findUserByEmail(email);
  // Always run the hash check, so response time doesn't reveal whether the email exists.
  const ok = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) throw new ApiError(401, "That email and password don't match.");
  reset(`login:${clientIp(request)}:`);
  await createSession(user.id);
  return Response.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } }, { headers: noStore });
});
