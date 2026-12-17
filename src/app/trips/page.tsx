import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock, Luggage, Users } from "lucide-react";
import { Badge, PageHero, statusTone } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { destTheme } from "@/lib/theme";
import { requireUser } from "@/lib/server/auth/guards";
import { enquiriesForUser } from "@/lib/server/repo/enquiries";
import { tripsForUser } from "@/lib/server/repo/trips";

export const metadata: Metadata = { title: "My trips", robots: { index: false } };

export default async function TripsPage() {
  const user = await requireUser("/trips");
  const trips = tripsForUser(user.id);
  const waiting = enquiriesForUser(user.id);

  return (
    <>
      <PageHero eyebrow={`Kia ora, ${user.name.split(" ")[0]}`} title="My trips" subtitle="Everything for your upcoming travel in one place: quotes, flights, documents and reminders.">
        <Link href="/plan" className="btn-sun">Plan a new trip</Link>
      </PageHero>
      <div className="mx-auto max-w-5xl space-y-6 px-4 pb-10 pt-4 sm:px-6">
        {waiting.length > 0 && (
          <section aria-labelledby="waiting-heading">
            <h2 id="waiting-heading" className="mb-3 text-sm font-bold uppercase tracking-wide text-muted">Waiting for a quote</h2>
            <ul className="space-y-2">
              {waiting.map((e) => (
                <li key={e.id} className="card flex flex-wrap items-center gap-3 p-4 text-sm">
                  <Clock className="h-4 w-4 text-sun-700" aria-hidden />
                  <span className="font-semibold">{e.destination}</span>
                  <span className="text-ink-soft">{formatDate(e.departDate)} – {formatDate(e.returnDate)}</span>
                  <span className="ml-auto text-muted">{e.id} · sent {formatDate(e.createdAt)}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {trips.length === 0 && waiting.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 p-10 text-center">
            <Luggage className="h-10 w-10 text-crimson-600" aria-hidden />
            <h2 className="text-lg font-semibold">No trips yet</h2>
            <p className="max-w-md text-ink-soft">When an advisor sends you a quote, your trip appears here. Start with an idea, or ask for a quote straight away.</p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Link href="/plan" className="btn-primary">Plan with AI</Link>
              <Link href="/enquiry" className="btn-secondary">Get a quote</Link>
            </div>
          </div>
        ) : (
          <ul className="space-y-4">
            {trips.map((t) => {
              const th = destTheme(t.destination);
              return (
                <li key={t.id}>
                  <Link href={`/trips/${t.id}`} className="card group flex flex-col gap-4 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-lg sm:flex-row sm:items-center">
                    <div className={`grid h-20 w-full shrink-0 place-items-center rounded-xl bg-gradient-to-br sm:w-24 ${th.gradient} text-white shadow-md`}>
                      <th.icon className="h-9 w-9" aria-hidden />
                    </div>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold">{t.title}</h2>
                        <Badge tone={statusTone(t.status)}>{t.status}</Badge>
                      </div>
                      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
                        <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4" aria-hidden />{formatDate(t.departDate)} – {formatDate(t.returnDate)}</span>
                        <span className="inline-flex items-center gap-1"><Users className="h-4 w-4" aria-hidden />{t.adults + t.children} travellers</span>
                        <span>Advisor: {t.advisorName}</span>
                      </p>
                      {t.status === "Disrupted" && <p className="mt-2 text-sm font-medium text-coral-600">Your flight has changed. {t.advisorName.split(" ")[0]} is preparing options for you.</p>}
                      {t.status === "Quote ready" && <p className="mt-2 text-sm font-medium text-sun-700">Your quote is ready. Choose an option to pay the deposit.</p>}
                    </div>
                    <ArrowRight className="hidden h-5 w-5 text-muted transition group-hover:translate-x-1 group-hover:text-brand-600 sm:block" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
