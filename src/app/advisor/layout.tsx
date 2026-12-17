import type { Metadata } from "next";
import { requireAdvisor } from "@/lib/server/auth/guards";
import { workbenchCounts } from "@/lib/server/repo/workbench";
import { AdvisorNav } from "./AdvisorNav";

export const metadata: Metadata = { title: { default: "Advisor workbench", template: "%s · Advisor workbench" }, robots: { index: false } };

export default async function AdvisorLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdvisor("/advisor");
  const initials = user.name.split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[230px_1fr]">
      <aside className="lg:sticky lg:top-22 lg:self-start">
        <div className="mb-4 hidden items-center gap-3 lg:flex">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-sky-600 to-violet-600 text-sm font-bold text-white" aria-hidden>{initials}</span>
          <div>
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="text-xs text-muted">Travel advisor</p>
          </div>
        </div>
        <AdvisorNav counts={workbenchCounts()} />
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
