import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { listDrafts } from "@/lib/server/repo/workbench";
import { DraftCard } from "./DraftCard";

export const metadata: Metadata = { title: "Approvals" };

export default function ApprovalsPage() {
  const drafts = listDrafts();
  const pending = drafts.filter((d) => d.status === "pending");
  const decided = drafts.filter((d) => d.status !== "pending");
  return (
    <>
      <PageHeader eyebrow="Advisor workbench" title="Approvals" />
      <p className="-mt-5 mb-6 max-w-2xl text-sm text-ink-soft">
        Nothing the AI writes reaches a client until you approve it. Check every price, date and rule against the linked source.
      </p>
      {pending.length === 0 && <p className="card p-6 text-ink-soft">No drafts are waiting for approval.</p>}
      <div className="space-y-5">
        {pending.map((d) => <DraftCard key={d.id} draft={d} />)}
      </div>
      {decided.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-sm font-bold uppercase tracking-wide text-muted">Recently decided</h2>
          <div className="space-y-5">
            {decided.map((d) => <DraftCard key={d.id} draft={d} />)}
          </div>
        </>
      )}
    </>
  );
}
