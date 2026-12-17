import type { Metadata } from "next";
import { PageHero } from "@/components/ui";
import { Bot, FileText, MessageSquareWarning, RefreshCcw, ShieldCheck } from "lucide-react";

const sections = [
  { id: "terms", icon: FileText, color: "from-sky-600 to-indigo-600", title: "Booking terms", body: "Placeholder. To be drafted and reviewed by a New Zealand lawyer before launch. Will cover our obligations under the Consumer Guarantees Act and Fair Trading Act." },
  { id: "cancellation", icon: RefreshCcw, color: "from-orange-500 to-rose-600", title: "Cancellation and change policy", body: "Placeholder. Supplier terms are shown on every quote and must be acknowledged before paying. Our own service fees will be listed here." },
  { id: "privacy", icon: ShieldCheck, color: "from-teal-600 to-emerald-600", title: "Privacy policy", body: "Placeholder. Will explain how we collect, store and protect personal information, including passport details, under the Privacy Act 2020, where data is hosted, and how to request a copy of your information." },
  { id: "complaints", icon: MessageSquareWarning, color: "from-amber-500 to-orange-600", title: "Complaints process", body: "Placeholder. How to raise a concern, our response times, and external options. TAANZ details to be added if ST Travels NZ is a member." },
  { id: "ai", icon: Bot, color: "from-violet-600 to-fuchsia-600", title: "How we use AI", body: "AI drafts ideas, itineraries and messages. An ST advisor checks and approves everything before it reaches you. The planner never confirms prices, visa, entry or health rules without a link to an official source, and is not a substitute for your advisor's advice." },
];

export const metadata: Metadata = { title: "Terms, privacy and how we work", alternates: { canonical: "/legal" } };

export default function LegalPage() {
  return (
    <>
    <PageHero eyebrow="Policies" title="Terms, privacy and how we work" tone="lagoon" />
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-4 sm:px-6">
      <div className="space-y-4">
        {sections.map((s) => (
          <section key={s.id} id={s.id} className="card flex scroll-mt-24 gap-4 p-6 shadow-sm">
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${s.color} text-white shadow`}><s.icon className="h-5 w-5" aria-hidden /></span>
            <div>
            <h2 className="font-bold">{s.title}</h2>
            <p className="mt-2 text-sm text-ink-soft">{s.body}</p>
            </div>
          </section>
        ))}
      </div>
    </div>
    </>
  );
}
