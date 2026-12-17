import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { safeNext } from "@/lib/server/auth/guards";
import { getCurrentUser } from "@/lib/server/auth/session";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next);
  if (await getCurrentUser()) redirect(next);
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-1 text-2xl font-extrabold tracking-tight">Create your account</h1>
      <p className="mb-6 text-ink-soft">Use the same email as your enquiry and we&apos;ll link your quotes to it automatically.</p>
      <AuthForm mode="signup" next={next} />
    </div>
  );
}
