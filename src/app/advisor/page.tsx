import Link from "next/link";
import { AlertOctagon, ArrowRight, Clock, FileSignature, Inbox, Timer } from "lucide-react";
import { Badge, SectionTitle } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { nzDateTime, timeAgo } from "@/lib/time";
import { requireAdvisor } from "@/lib/server/auth/guards";
import { get } from "@/lib/server/db";
import { recentAudit } from "@/lib/server/repo/audit";
import { listEnquiries } from "@/lib/server/repo/enquiries";
import { listDrafts, listOpenAlerts } from "@/lib/server/repo/workbench";

/** Average hours from enquiry to quote over the last 30 days, or null if none yet. */
function avgTimeToQuote() {
  const row = get<{ h: number | null }>(
    "SELECT AVG((julianday(t.created_at) - julianday(e.created_at)) * 24) AS h FROM trips t JOIN enquiries e ON e.id = t.enquiry_id WHERE t.created_at >= ?",
    new Date(Date.now() - 30 * 86_400_000).toISOString(),
  );
  if (row?.h == null) return "—";
  const h = Math.floor(row.h);
  return `${h}h ${Math.round((row.h - h) * 60)}m`;
}

export default async function AdvisorDashboard() {
  const user = await requireAdvisor("/advisor");
  const alerts = listOpenAlerts();
  const drafts = listDrafts("pending");
  const enquiries = listEnquiries({ status: "new" });
  const auditLog = recentAudit(10);
  const highAlerts = alerts.filter((a) => a.severity === "high").length;
  const hour = Number(new Intl.DateTimeFormat("en-NZ", { hour: "numeric", hourCycle: "h23", timeZone: "Pacific/Auckland" }).format(new Date()));
  const greeting = hour < 12 ? "Mōrena" : "Kia ora";
  const summary = [
    highAlerts ? `${highAlerts} urgent flight change${highAlerts === 1 ? "" : "s"} need${highAlerts === 1 ? "s" : ""} you first.` : "No urgent flight changes.",
    drafts.length ? `${drafts.length} draft${drafts.length === 1 ? " is" : "s are"} waiting for approval.` : "No drafts waiting.",
  ].join(" ");
  const stats = [
    { label: "Open alerts", value: alerts.length, icon: AlertOctagon, tone: "text-white bg-gradient-to-br from-rose-500 to-red-600", href: "/advisor/alerts" },
    { label: "Drafts to approve", value: drafts.length, icon: FileSignature, tone: "text-white bg-gradient-to-br from-amber-400 to-orange-600", href: "/advisor/approvals" },
    { label: "New enquiries", value: enquiries.length, icon: Inbox, tone: "text-white bg-gradient-to-br from-sky-500 to-indigo-600", href: "/advisor/enquiries" },
    { label: "Avg time to quote (30 days)", value: avgTimeToQuote(), icon: Timer, tone: "text-white bg-gradient-to-br from-teal-500 to-emerald-600", href: undefined },
  ];

  return (
    <>
      <div className="relative mb-6 overflow-clip rounded-3xl bg-gradient-to-br from-crimson-700 via-crimson-600 to-rosegold-600 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-amber-300 via-orange-400 to-rose-500 opacity-80" aria-hidden />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-amber-300">Advisor workbench</p>
            <h1 className="text-3xl font-extrabold tracking-tight">{greeting}, {user.name.split(" ")[0]}</h1>
            <p className="mt-1 text-white/90">{summary}</p>
          </div>
          <Link href="/advisor/quotes/new" className="btn-sun">New quote</Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => {
          const body = (
            <>
              <span className={`grid h-12 w-12 place-items-center rounded-2xl shadow-md ${s.tone}`}><s.icon className="h-5 w-5" aria-hidden /></span>
              <div>
                <p className="text-2xl font-bold">{s.value}</p>
                <p className="text-sm text-ink-soft">{s.label}</p>
              </div>
            </>
          );
          const cls = "card flex items-center gap-4 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md";
          return s.href ? <Link key={s.label} href={s.href} className={cls}>{body}</Link> : <div key={s.label} className={cls}>{body}</div>;
        })}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="card p-6">
          <SectionTitle action={<Link href="/advisor/alerts" className="text-sm font-semibold text-brand-600">View all</Link>}>Disruption alerts</SectionTitle>
          {alerts.length === 0 && <p className="text-sm text-ink-soft">No open alerts.</p>}
          <ul className="divide-y divide-line">
            {alerts.slice(0, 5).map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-3">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${a.severity === "high" ? "bg-coral-600" : a.severity === "medium" ? "bg-sun-500" : "bg-muted"}`} aria-hidden />
                <div className="flex-1 text-sm">
                  <p className="font-medium">{a.flight} · {a.change}</p>
                  <p className="text-muted">{a.clientName} · {a.tripId}</p>
                </div>
                <span className="text-xs text-muted">{timeAgo(a.detectedAt)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-6">
          <SectionTitle action={<Link href="/advisor/approvals" className="text-sm font-semibold text-brand-600">Review</Link>}>Waiting for your approval</SectionTitle>
          {drafts.length === 0 && <p className="text-sm text-ink-soft">Nothing waiting. Nice work.</p>}
          <ul className="space-y-3">
            {drafts.slice(0, 4).map((d) => (
              <li key={d.id}>
                <Link href="/advisor/approvals" className="block rounded-xl border border-line p-4 hover:border-brand-500">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{d.kind} · {d.clientName}</p>
                    <Badge tone="sun">AI draft</Badge>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{d.body}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section id="enquiries" className="card mt-6 scroll-mt-24 p-6">
        <SectionTitle action={<Link href="/advisor/enquiries" className="text-sm font-semibold text-brand-600">All enquiries</Link>}>New enquiries</SectionTitle>
        {enquiries.length === 0 && <p className="text-sm text-ink-soft">No new enquiries.</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-xs uppercase text-muted">
              <tr>
                <th className="py-2 pr-4 font-semibold">Client</th>
                <th className="py-2 pr-4 font-semibold">Trip</th>
                <th className="py-2 pr-4 font-semibold">Dates</th>
                <th className="py-2 pr-4 font-semibold">Source</th>
                <th className="py-2 font-semibold"><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {enquiries.map((e) => (
                <tr key={e.id}>
                  <td className="py-3 pr-4">
                    <p className="font-medium">{e.contactName}</p>
                    <p className="inline-flex items-center gap-1 text-xs text-muted"><Clock className="h-3 w-3" aria-hidden />{timeAgo(e.createdAt)}</p>
                  </td>
                  <td className="py-3 pr-4">{e.destination} <span className="text-muted">· {e.travellerCount} pax</span></td>
                  <td className="py-3 pr-4">{formatDate(e.departDate)} – {formatDate(e.returnDate)}</td>
                  <td className="py-3 pr-4"><Badge tone={e.source.startsWith("AI") ? "sun" : "neutral"}>{e.source}</Badge></td>
                  <td className="py-3 text-right">
                    <Link href={`/advisor/quotes/new?enquiry=${e.id}`} className="inline-flex items-center gap-1 font-semibold text-brand-600">Quote <ArrowRight className="h-4 w-4" aria-hidden /></Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card mt-6 p-6">
        <SectionTitle>Audit trail</SectionTitle>
        <ul className="space-y-2 text-sm">
          {auditLog.map((l) => (
            <li key={l.id} className="flex flex-wrap gap-x-3 text-ink-soft">
              <span className="font-mono text-xs text-muted">{nzDateTime(l.at)}</span>
              <span className="font-medium text-ink">{l.who}</span>
              <span>{l.what}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
