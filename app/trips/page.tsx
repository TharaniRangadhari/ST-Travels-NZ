import Link from "next/link";
import { ArrowRight, CalendarDays, Users } from "lucide-react";
import { Badge, PageHero, statusTone } from "@/components/ui";
import { trips } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { destTheme } from "@/lib/theme";

export default function TripsPage() {
  return (
    <>
    <PageHero eyebrow="Kia ora, Aroha" title="My trips" subtitle="Everything for your upcoming travel in one place: quotes, flights, documents and reminders.">
      <Link href="/plan" className="btn-sun">Plan a new trip</Link>
    </PageHero>
    <div className="mx-auto max-w-5xl px-4 pb-10 pt-4 sm:px-6">

      <div className="space-y-4">
        {trips.map((t) => (
          <Link key={t.id} href={`/trips/${t.id}`} className="card group flex flex-col gap-4 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-lg sm:flex-row sm:items-center">
            {(() => {
              const th = destTheme(t.destination);
              return (
                <div className={`grid h-20 w-full shrink-0 place-items-center rounded-xl bg-gradient-to-br sm:w-24 ${th.gradient} text-white shadow-md`}>
                  <th.icon className="h-9 w-9" aria-hidden />
                </div>
              );
            })()}
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold">{t.title}</h2>
                <Badge tone={statusTone(t.status)}>{t.status}</Badge>
              </div>
              <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-soft">
                <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4" aria-hidden />{formatDate(t.departDate)} – {formatDate(t.returnDate)}</span>
                <span className="inline-flex items-center gap-1"><Users className="h-4 w-4" aria-hidden />{t.adults + t.children} travellers</span>
                <span>Advisor: {t.advisor}</span>
              </p>
              {t.status === "Disrupted" && <p className="mt-2 text-sm font-medium text-coral-600">Your flight has changed. Priya is preparing options for you.</p>}
              {t.status === "Quote ready" && <p className="mt-2 text-sm font-medium text-sun-700">Your quote is ready. Choose an option to pay the deposit.</p>}
            </div>
            <ArrowRight className="hidden h-5 w-5 text-muted transition group-hover:translate-x-1 group-hover:text-brand-600 sm:block" aria-hidden />
          </Link>
        ))}
      </div>
    </div>
    </>
  );
}
