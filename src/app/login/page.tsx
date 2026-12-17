import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { safeNext } from "@/lib/server/auth/guards";
import { getCurrentUser } from "@/lib/server/auth/session";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  const user = await getCurrentUser();
  if (user) redirect(next === "/trips" && user.role === "advisor" ? "/advisor" : next);
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-1 text-2xl font-extrabold tracking-tight">Sign in</h1>
      <p className="mb-6 text-ink-soft">See your trips, quotes and messages from your advisor.</p>
      <AuthForm mode="login" next={next} />
    </div>
  );
}
