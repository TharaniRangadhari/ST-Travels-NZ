import Link from "next/link";
import { AlertOctagon, ArrowRight, Clock, FileSignature, Inbox, Timer } from "lucide-react";
import { Badge, SectionTitle } from "@/components/ui";
import { alerts, auditLog, drafts, enquiries } from "@/lib/data";

const stats = [
  { label: "Open alerts", value: alerts.length, icon: AlertOctagon, tone: "text-white bg-gradient-to-br from-rose-500 to-red-600" },
  { label: "Drafts to approve", value: drafts.length, icon: FileSignature, tone: "text-white bg-gradient-to-br from-amber-400 to-orange-600" },
  { label: "New enquiries", value: enquiries.length, icon: Inbox, tone: "text-white bg-gradient-to-br from-sky-500 to-indigo-600" },
  { label: "Avg time to quote", value: "3h 10m", icon: Timer, tone: "text-white bg-gradient-to-br from-teal-500 to-emerald-600" },
];

export default function AdvisorDashboard() {
  return (
    <>
      <div className="relative mb-6 overflow-clip rounded-3xl bg-gradient-to-br from-crimson-700 via-crimson-600 to-rosegold-600 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-gradient-to-br from-amber-300 via-orange-400 to-rose-500 opacity-80" aria-hidden />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-amber-300">Advisor workbench</p>
            <h1 className="text-3xl font-extrabold tracking-tight">Mōrena, Priya</h1>
            <p className="mt-1 text-white/90">1 cancelled flight needs you first. 2 drafts are waiting for approval.</p>
          </div>
          <Link href="/advisor/quotes/new" className="btn-sun">New quote</Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="card flex items-center gap-4 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <span className={`grid h-12 w-12 place-items-center rounded-2xl shadow-md ${s.tone}`}><s.icon className="h-5 w-5" aria-hidden /></span>
            <div>
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-sm text-ink-soft">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className="card p-6">
          <SectionTitle action={<Link href="/advisor/alerts" className="text-sm font-semibold text-brand-600">View all</Link>}>Disruption alerts</SectionTitle>
          <ul className="divide-y divide-line">
            {alerts.map((a) => (
              <li key={a.id} className="flex items-center gap-3 py-3">
                <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${a.severity === "high" ? "bg-coral-600" : a.severity === "medium" ? "bg-sun-500" : "bg-muted"}`} aria-hidden />
                <div className="flex-1 text-sm">
                  <p className="font-medium">{a.flight} · {a.change}</p>
                  <p className="text-muted">{a.client} · {a.tripId}</p>
                </div>
                <span className="text-xs text-muted">{a.detected}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-6">
          <SectionTitle action={<Link href="/advisor/approvals" className="text-sm font-semibold text-brand-600">Review</Link>}>Waiting for your approval</SectionTitle>
          <ul className="space-y-3">
            {drafts.map((d) => (
              <li key={d.id}>
                <Link href="/advisor/approvals" className="block rounded-xl border border-line p-4 hover:border-brand-500">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{d.kind} · {d.client}</p>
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
        <SectionTitle>New enquiries</SectionTitle>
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
                    <p className="font-medium">{e.client}</p>
                    <p className="inline-flex items-center gap-1 text-xs text-muted"><Clock className="h-3 w-3" aria-hidden />{e.received}</p>
                  </td>
                  <td className="py-3 pr-4">{e.trip} <span className="text-muted">· {e.travellers} pax</span></td>
                  <td className="py-3 pr-4">{e.dates}</td>
                  <td className="py-3 pr-4"><Badge tone={e.source.startsWith("AI") ? "sun" : "neutral"}>{e.source}</Badge></td>
                  <td className="py-3 text-right">
                    <Link href="/advisor/quotes/new" className="inline-flex items-center gap-1 font-semibold text-brand-600">Quote <ArrowRight className="h-4 w-4" aria-hidden /></Link>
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
          {auditLog.map((l, i) => (
            <li key={i} className="flex flex-wrap gap-x-3 text-ink-soft">
              <span className="font-mono text-xs text-muted">{l.at}</span>
              <span className="font-medium text-ink">{l.who}</span>
              <span>{l.what}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
