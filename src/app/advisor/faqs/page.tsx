import type { Metadata } from "next";
import { getIndexStats } from "@/lib/kb";
import { listCategories, listFaqs } from "@/lib/server/repo/faqs";
import { FaqEditor } from "./FaqEditor";

export const metadata: Metadata = { title: "Assistant answers" };

export default function FaqReviewPage() {
  const categories = listCategories();
  const faqs = listFaqs();
  const stats = getIndexStats();
  const reviewed = faqs.filter((f) => f.reviewedAt).length;

  return (
    <>
      <div className="relative mb-6 overflow-clip rounded-3xl bg-gradient-to-br from-violet-700 via-fuchsia-700 to-rose-600 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-amber-300/40" aria-hidden />
        <p className="relative text-sm font-bold uppercase tracking-wide text-amber-200">Advisor workbench</p>
        <h1 className="relative text-3xl font-extrabold tracking-tight">Assistant answers</h1>
        <p className="relative mt-1 max-w-2xl text-white/90">
          The {stats.faqs} questions the trip assistant answers, in {stats.categories} topics. {reviewed} of {stats.faqs} have been checked by an advisor.
        </p>
      </div>

      <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        Edit an answer and save: the assistant uses it from the next question. Saving an edit clears its review mark unless you tick &quot;Mark as reviewed&quot;. Never add prices, visa rules or health rules as facts; link the official source instead.
      </div>

      <nav aria-label="Topics" className="mb-6 flex flex-wrap gap-2">
        {categories.map((c) => (
          <a key={c.id} href={`#${c.id}`} className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-ink-soft shadow-sm ring-1 ring-line hover:text-violet-700">
            {c.name} <span className="text-muted">({faqs.filter((f) => f.category === c.id).length})</span>
          </a>
        ))}
      </nav>

      <div className="space-y-8">
        {categories.map((c) => (
          <section key={c.id} id={c.id} className="scroll-mt-24" aria-labelledby={`${c.id}-h`}>
            <h2 id={`${c.id}-h`} className="mb-3 text-lg font-bold">{c.name}</h2>
            <div className="space-y-3">
              {faqs.filter((f) => f.category === c.id).map((f) => <FaqEditor key={f.id} faq={f} />)}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
