import { ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui";
import { categories, faqs, indexStats } from "@/lib/kb";
import data from "@/data/faqs.json";

export default function FaqReviewPage() {
  return (
    <>
      <div className="relative mb-6 overflow-clip rounded-3xl bg-gradient-to-br from-violet-700 via-fuchsia-700 to-rose-600 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-amber-300/40" aria-hidden />
        <p className="relative text-sm font-bold uppercase tracking-wide text-amber-200">Advisor workbench</p>
        <h1 className="relative text-3xl font-extrabold tracking-tight">Assistant answers</h1>
        <p className="relative mt-1 max-w-2xl text-white/90">
          The {indexStats.faqs} questions the trip assistant answers, sorted into {indexStats.categories} topics. Every answer is a draft until an advisor has checked it.
        </p>
      </div>

      <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <strong>Stored in</strong> <code className="rounded bg-white px-1.5 py-0.5">data/faqs.json</code> (updated {data.updated}). Edit that file to change an answer; the assistant picks it up when the server reloads. Never add prices, visa rules or health rules as facts.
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
          <section key={c.id} id={c.id} className="scroll-mt-24">
            <h2 className="mb-3 text-lg font-bold">{c.name}</h2>
            <div className="space-y-3">
              {faqs.filter((f) => f.category === c.id).map((f) => (
                <article key={f.id} className="card p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="font-semibold">{f.question}</h3>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-muted">{f.id}</span>
                      <Badge tone="sun">Draft</Badge>
                    </div>
                  </div>
                  <p className="mt-2 text-sm text-ink-soft">{f.answer}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                    {f.keywords.map((k) => <span key={k} className="rounded-full bg-canvas px-2 py-0.5 text-muted ring-1 ring-line">{k}</span>)}
                  </div>
                  {f.links.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-3 text-xs">
                      {f.links.map((l) => (
                        <span key={l.href} className="inline-flex items-center gap-1 font-medium text-sky-700">
                          {l.label} {l.external && <ExternalLink className="h-3 w-3" aria-hidden />} <span className="text-muted">({l.href})</span>
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
