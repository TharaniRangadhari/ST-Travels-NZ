import type { Metadata } from "next";
import { PageHero } from "@/components/ui";
import { requireUser } from "@/lib/server/auth/guards";
import { AccountForms } from "./AccountForms";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

export default async function AccountPage() {
  const user = await requireUser("/account");
  return (
    <>
      <PageHero eyebrow="Your account" title={`Kia ora, ${user.name.split(" ")[0]}`} subtitle="Your details, your data and how we contact you." />
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <AccountForms user={user} />
      </div>
    </>
  );
}
