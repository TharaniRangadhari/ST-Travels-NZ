import type { Metadata } from "next";
import Link from "next/link";
import { AlertOctagon, Clock3, Info, TriangleAlert } from "lucide-react";
import { Badge, PageHeader } from "@/components/ui";
import { timeAgo } from "@/lib/time";
import { listOpenAlerts } from "@/lib/server/repo/workbench";
import { AlertActions, CheckNowButton } from "./AlertActions";

export const metadata: Metadata = { title: "Disruption watch" };

const sev = {
  high: { icon: AlertOctagon, cls: "text-coral-600 bg-coral-50" },
  medium: { icon: TriangleAlert, cls: "text-sun-700 bg-sun-50" },
  low: { icon: Info, cls: "text-ink-soft bg-canvas" },
};

export default function AlertsPage() {
  const alerts = listOpenAlerts();
  return (
    <>
      <PageHeader eyebrow="Advisor workbench" title="Disruption watch">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-ink-soft">Flight-status feed: mock (checked hourly)</span>
          <CheckNowButton />
        </div>
      </PageHeader>

      {alerts.length === 0 && <p className="card p-6 text-ink-soft">No open alerts. Upcoming flights look fine.</p>}
      <div className="space-y-4">
        {alerts.map((a) => {
          const s = sev[a.severity];
          return (
            <article key={a.id} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${s.cls}`}><s.icon className="h-6 w-6" aria-hidden /></span>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">{a.flight}</h2>
                  <Badge tone={a.severity === "high" ? "coral" : a.severity === "medium" ? "sun" : "neutral"}>{a.change}</Badge>
                </div>
                <p className="mt-1 text-sm text-ink-soft">
                  {a.clientName} · {a.tripId} · <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" aria-hidden />detected {timeAgo(a.detectedAt)}</span>
                </p>
                {a.draftId && <p className="mt-1 text-sm text-sun-700">A message has been drafted and is waiting for your approval.</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/trips/${a.tripId}`} className="btn-secondary">Open trip</Link>
                <AlertActions id={a.id} hasDraft={!!a.draftId} />
              </div>
            </article>
          );
        })}
      </div>

      <p className="mt-6 text-xs text-muted">Phase 1 imports bookings from a file. Live booking-system links come after launch if data access allows.</p>
    </>
  );
}
