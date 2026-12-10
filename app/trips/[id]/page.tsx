import Link from "next/link";
import { notFound } from "next/navigation";
import { AlertOctagon, ArrowLeft, Bell, CheckCircle2, Circle, FileText, Lock, PlaneTakeoff } from "lucide-react";
import { Badge, SectionTitle, statusTone } from "@/components/ui";
import { destTheme } from "@/lib/theme";
import { getTrip, trips } from "@/lib/data";
import { formatDate, formatLocal, maskPassport, monthsBetween } from "@/lib/format";
import { QuotePanel } from "./QuotePanel";

export function generateStaticParams() {
  return trips.map((t) => ({ id: t.id }));
}

export default async function TripPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const trip = getTrip(id);
  if (!trip) notFound();
  const theme = destTheme(trip.destination);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link href="/trips" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> My trips
      </Link>
      <div className={`relative mb-8 overflow-clip rounded-3xl bg-gradient-to-br ${theme.gradient} p-6 text-white shadow-lg sm:p-8`}>
        <theme.icon className="pointer-events-none absolute -bottom-6 right-4 h-40 w-40 text-white/20" aria-hidden />
        <div className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 rounded-full bg-white/10" aria-hidden />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight drop-shadow-sm sm:text-4xl">{trip.title}</h1>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-ink shadow">{trip.status}</span>
          </div>
          <p className="mt-2 text-sm font-medium text-white drop-shadow-sm sm:text-base">
            {trip.id} · {formatDate(trip.departDate)} – {formatDate(trip.returnDate)} · Your advisor: <strong>{trip.advisor}</strong>
          </p>
        </div>
      </div>

      {trip.status === "Disrupted" && (
        <div role="alert" className="mb-6 flex gap-3 rounded-2xl border border-coral-600/30 bg-coral-50 p-5">
          <AlertOctagon className="h-6 w-6 shrink-0 text-coral-600" aria-hidden />
          <div>
            <p className="font-semibold text-coral-600">Your flight NZ 0006 has been cancelled by the airline</p>
            <p className="mt-1 text-sm text-ink-soft">Priya has been alerted and is preparing rebooking options. You&apos;ll hear from her shortly. No need to call the airline.</p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          {trip.quote && <QuotePanel trip={trip} />}

          <section className="card p-6">
            <SectionTitle>Flights <span className="ml-1 text-xs font-normal text-muted">(local time at each airport)</span></SectionTitle>
            <ul className="divide-y divide-line">
              {trip.segments.map((s) => {
                const dep = formatLocal(s.departUtc, s.from.tz);
                const arr = formatLocal(s.arriveUtc, s.to.tz);
                return (
                  <li key={s.id} className="grid gap-3 py-4 sm:grid-cols-[1fr_auto_1fr_auto] sm:items-center">
                    <div>
                      <p className="text-2xl font-bold">{s.from.code}</p>
                      <p className="text-sm text-ink-soft">{s.from.city}</p>
                      <p className="text-sm font-medium">{dep.date}, {dep.time}</p>
                    </div>
                    <div className="flex flex-col items-center text-xs text-muted">
                      <PlaneTakeoff className="h-5 w-5" aria-hidden />
                      {s.flight}
                    </div>
                    <div className="sm:text-right">
                      <p className="text-2xl font-bold">{s.to.code}</p>
                      <p className="text-sm text-ink-soft">{s.to.city}</p>
                      <p className="text-sm font-medium">{arr.date}, {arr.time}</p>
                    </div>
                    <div className="sm:pl-4">
                      <Badge tone={statusTone(s.status)}>{s.status}</Badge>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="card p-6">
            <SectionTitle action={<span className="inline-flex items-center gap-1 text-xs text-muted"><Lock className="h-3.5 w-3.5" aria-hidden /> Passport numbers are masked</span>}>
              Travellers
            </SectionTitle>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-muted">
                  <tr><th className="py-2 pr-4 font-semibold">Name as on passport</th><th className="py-2 pr-4 font-semibold">Passport</th><th className="py-2 font-semibold">Expires</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {trip.travellers.map((t) => {
                    const short = monthsBetween(trip.returnDate, t.passportExpiry) < 6;
                    return (
                      <tr key={t.id}>
                        <td className="py-3 pr-4 font-medium">{t.givenNames} <span className="uppercase">{t.surname}</span></td>
                        <td className="py-3 pr-4 font-mono">{maskPassport(t.passportNumber)}</td>
                        <td className="py-3">
                          {formatDate(t.passportExpiry)}
                          {short && <span className="ml-2"><Badge tone="sun">Check validity</Badge></span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-6">
            <SectionTitle><span className="inline-flex items-center gap-2"><Bell className="h-4 w-4" aria-hidden /> Reminders</span></SectionTitle>
            <ul className="space-y-3">
              {trip.reminders.map((r) => (
                <li key={r.id} className="flex gap-3 text-sm">
                  {r.done ? <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-500" aria-label="Done" /> : <Circle className="h-5 w-5 shrink-0 text-line" aria-label="To do" />}
                  <div>
                    <p className={r.done ? "text-muted line-through" : "font-medium"}>{r.type}</p>
                    <p className="text-xs text-muted">{formatDate(r.due)}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-muted">Sent by email and text. <button className="underline">Change preferences</button></p>
          </section>

          <section className="card p-6">
            <SectionTitle>Documents</SectionTitle>
            <ul className="space-y-2">
              {trip.documents.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2.5 text-sm">
                  <span className="inline-flex items-center gap-2"><FileText className="h-4 w-4 text-muted" aria-hidden />{d.name}</span>
                  {d.ready ? <button className="font-semibold text-brand-600 hover:underline">View</button> : <span className="text-xs text-muted">Not ready</span>}
                </li>
              ))}
            </ul>
          </section>

          <section className="card border-0 bg-gradient-to-br from-violet-700 via-fuchsia-700 to-rose-600 p-6 text-white">
            <p className="font-semibold">Need a hand?</p>
            <p className="mt-1 text-sm text-white/90">Message {trip.advisor.split(" ")[0]} directly. Replies within one working day, faster during disruptions.</p>
            <button className="btn mt-4 w-full bg-white text-violet-800 hover:bg-violet-50">Message your advisor</button>
          </section>
        </aside>
      </div>
    </div>
  );
}
