import Link from "next/link";
import { AlertOctagon, Clock3, Info, TriangleAlert } from "lucide-react";
import { Badge, PageHeader } from "@/components/ui";
import { alerts } from "@/lib/data";

const sev = {
  high: { icon: AlertOctagon, cls: "text-coral-600 bg-coral-50", label: "High" },
  medium: { icon: TriangleAlert, cls: "text-sun-700 bg-sun-50", label: "Medium" },
  low: { icon: Info, cls: "text-ink-soft bg-canvas", label: "Low" },
};

export default function AlertsPage() {
  return (
    <>
      <PageHeader eyebrow="Advisor workbench" title="Disruption watch">
        <span className="inline-flex items-center gap-2 text-sm text-ink-soft">
          <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand-500" /></span>
          Flight-status feed (mock) · checked 1 min ago
        </span>
      </PageHeader>

      <div className="space-y-4">
        {alerts.map((a) => {
          const s = sev[a.severity];
          return (
            <article key={a.id} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${s.cls}`}><s.icon className="h-6 w-6" aria-hidden /></span>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold">{a.flight}</p>
                  <Badge tone={a.severity === "high" ? "coral" : a.severity === "medium" ? "sun" : "neutral"}>{a.change}</Badge>
                </div>
                <p className="mt-1 text-sm text-ink-soft">
                  {a.client} · {a.tripId} · <span className="inline-flex items-center gap-1"><Clock3 className="h-3.5 w-3.5" aria-hidden />detected {a.detected}</span>
                </p>
                {a.draftId && <p className="mt-1 text-sm text-sun-700">A rebooking message has been drafted and is waiting for your approval.</p>}
              </div>
              <div className="flex gap-2">
                <Link href={`/trips/${a.tripId}`} className="btn-secondary">Open trip</Link>
                {a.draftId ? (
                  <Link href="/advisor/approvals" className="btn-primary">Review draft</Link>
                ) : (
                  <button className="btn-primary">Draft message</button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <p className="mt-6 text-xs text-muted">Phase 1 imports bookings from a file. Live booking-system links come after launch if data access allows.</p>
    </>
  );
}
