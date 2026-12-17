import "server-only";
import { forbidden, redirect } from "next/navigation";
import type { SessionUser } from "@/lib/types";
import { getCurrentUser } from "./session";

// Authorisation checks for pages (server components). The proxy only does a quick
// cookie check for redirects; these are the checks that actually protect the data.

function loginUrl(next: string) {
  return `/login?next=${encodeURIComponent(next)}`;
}

export async function requireUser(next: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(loginUrl(next));
  return user;
}

export async function requireAdvisor(next: string): Promise<SessionUser> {
  const user = await requireUser(next);
  if (user.role !== "advisor") forbidden();
  return user;
}

/** Only accept same-site relative paths, so ?next= cannot send people to another site. */
export function safeNext(next: string | null | undefined, fallback = "/trips") {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}
