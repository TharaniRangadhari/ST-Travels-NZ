import { signupSchema } from "@/lib/validation";
import { hashPassword } from "@/lib/server/auth/password";
import { createSession } from "@/lib/server/auth/session";
import { ApiError, noStore, rateLimit, readJson, route } from "@/lib/server/http";
import { createUser, findUserByEmail } from "@/lib/server/repo/users";
import { audit } from "@/lib/server/repo/audit";

// POST /api/auth/signup { name, email, password } → creates a client account and signs in.
export const POST = route(async (request) => {
  rateLimit(request, "signup");
  const input = await readJson(request, signupSchema);
  if (findUserByEmail(input.email)) {
    throw new ApiError(409, "An account with this email already exists.", { email: "An account with this email already exists. Try signing in." });
  }
  const user = createUser({ email: input.email, name: input.name, passwordHash: await hashPassword(input.password) });
  await createSession(user.id);
  audit(user, "Created an account", "user", user.id);
  return Response.json({ user }, { status: 201, headers: noStore });
});
