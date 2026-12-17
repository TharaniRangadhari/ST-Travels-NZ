"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, FileDown, Plus, Sparkles, Trash2 } from "lucide-react";
import { AiDraftBadge, PageHeader, SectionTitle } from "@/components/ui";
import { FieldError, FormAlert } from "@/components/forms";
import { api } from "@/lib/api-client";
import { formatNZD } from "@/lib/format";
import type { EnquiryStatus } from "@/lib/types";

interface Option { label: string; airline: string; perAdult: string; perChild: string; terms: string; source: string }
const emptyOption: Option = { label: "", airline: "", perAdult: "", perChild: "", terms: "", source: "" };

interface EnquirySummary { id: string; clientName: string; destination: string; dates: string; travellers: number; notes: string | null; hasAccount: boolean; status: EnquiryStatus }

/** Parses a money field; empty or invalid input counts as 0. Works in cents to keep totals exact. */
const toCents = (s: string) => {
  const n = Number(s.replace(/[$,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : 0;
};

export function QuoteBuilder({ enquiry }: { enquiry: EnquirySummary }) {
  const [title, setTitle] = useState(`Trip to ${enquiry.destination}`);
  const [adults, setAdults] = useState(Math.max(1, enquiry.travellers));
  const [children, setChildren] = useState(0);
  const [depositPercent, setDepositPercent] = useState(20);
  const [options, setOptions] = useState<Option[]>([{ ...emptyOption }]);
  const [intro, setIntro] = useState("");
  const [introIsAi, setIntroIsAi] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [sentTrip, setSentTrip] = useState<string | null>(null);

  const total = (o: Option) => toCents(o.perAdult) * adults + toCents(o.perChild) * children;
  const update = (i: number, patch: Partial<Option>) => setOptions((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const missingSource = options.some((o) => (o.perAdult || o.perChild) && !o.source.trim());
  const closed = enquiry.status === "quoted" || enquiry.status === "closed";

  async function draftIntro() {
    setDrafting(true);
    const res = await api<{ body: string; mode: "ai" | "sample" }>("/api/ai/quote-intro", {
      body: { clientName: enquiry.clientName, trip: title, adults, children, options: options.filter((o) => o.label).map(({ label, airline, terms }) => ({ label, airline, terms })) },
    });
    setDrafting(false);
    if (!res.ok) return setError(res.error === "Please check the highlighted fields." ? "Add at least one labelled fare option first." : res.error);
    setIntro(res.data.body);
    setIntroIsAi(true);
  }

  async function send() {
    setSending(true);
    setError("");
    setFields({});
    const res = await api<{ tripId: string }>("/api/quotes", {
      body: {
        enquiryId: enquiry.id,
        title,
        adults,
        children,
        depositPercent,
        intro,
        options: options.map((o) => ({ ...o, perAdult: toCents(o.perAdult) / 100, perChild: toCents(o.perChild) / 100 })),
      },
    });
    setSending(false);
    if (!res.ok) {
      setError(res.error);
      setFields(res.fields);
      return;
    }
    setSentTrip(res.data.tripId);
    window.scrollTo({ top: 0 });
  }

  if (sentTrip) {
    return (
      <div className="card mx-auto max-w-xl p-8 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-brand-600" aria-hidden />
        <h1 className="mt-3 text-xl font-bold">Quote sent to {enquiry.clientName}</h1>
        <p className="mt-1 text-ink-soft">Trip {sentTrip} has been created and the client has been emailed a link.</p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href={`/trips/${sentTrip}`} className="btn-primary">View as client</Link>
          <Link href="/advisor/enquiries" className="btn-secondary">Back to enquiries</Link>
        </div>
      </div>
    );
  }

  const optErr = (i: number, k: keyof Option) => fields[`options.${i}.${k}`];

  return (
    <>
      <PageHeader eyebrow={`Advisor workbench · ${enquiry.id}`} title="Quote builder">
        <button className="btn-primary" disabled={missingSource || sending || closed || !enquiry.hasAccount} onClick={send}>
          <FileDown className="h-4 w-4" aria-hidden /> {sending ? "Sending…" : "Approve and send quote"}
        </button>
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {error && <FormAlert>{error}</FormAlert>}
          {closed && <FormAlert>This enquiry already has a quote.</FormAlert>}
          {!enquiry.hasAccount && <FormAlert>{enquiry.clientName} doesn&apos;t have an account yet. Ask them to sign up with the email on the enquiry, then send the quote.</FormAlert>}

          <section className="card grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <p className="label">Client</p>
              <p className="py-2.5 font-medium">{enquiry.clientName} <span className="text-sm text-muted">· {enquiry.destination}, {enquiry.dates}</span></p>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="title">Trip title (shown to client)</label>
              <input id="title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
              <FieldError id="title" message={fields.title} />
            </div>
            <div>
              <label className="label" htmlFor="adults">Adults</label>
              <input id="adults" type="number" min={1} max={12} className="input" value={adults} onChange={(e) => setAdults(Math.min(12, Math.max(1, Math.trunc(+e.target.value) || 1)))} />
            </div>
            <div>
              <label className="label" htmlFor="children">Children</label>
              <input id="children" type="number" min={0} max={12} className="input" value={children} onChange={(e) => setChildren(Math.min(12, Math.max(0, Math.trunc(+e.target.value) || 0)))} />
            </div>
            <div>
              <label className="label" htmlFor="deposit">Deposit %</label>
              <input id="deposit" type="number" min={0} max={100} className="input" value={depositPercent} onChange={(e) => setDepositPercent(Math.min(100, Math.max(0, Math.trunc(+e.target.value) || 0)))} />
            </div>
            {enquiry.notes && <p className="text-sm text-ink-soft sm:col-span-2 lg:col-span-4"><span className="font-medium text-ink">Client notes:</span> {enquiry.notes}</p>}
          </section>

          {options.map((o, i) => (
            <section key={i} className="card p-6" aria-labelledby={`opt-${i}`}>
              <SectionTitle action={options.length > 1 && (
                <button className="btn-ghost px-2 py-1 text-coral-600" onClick={() => setOptions((xs) => xs.filter((_, j) => j !== i))} aria-label={`Remove option ${i + 1}`}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              )}><span id={`opt-${i}`}>Fare option {i + 1}</span></SectionTitle>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor={`l${i}`}>Label</label>
                  <input id={`l${i}`} className="input" placeholder="e.g. Option B · Flexible" value={o.label} onChange={(e) => update(i, { label: e.target.value })} />
                  <FieldError id={`l${i}`} message={optErr(i, "label")} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor={`a${i}`}>Airline / supplier</label>
                  <input id={`a${i}`} className="input" value={o.airline} onChange={(e) => update(i, { airline: e.target.value })} />
                  <FieldError id={`a${i}`} message={optErr(i, "airline")} />
                </div>
                <div>
                  <label className="label" htmlFor={`pa${i}`}>Per adult (NZD)</label>
                  <input id={`pa${i}`} inputMode="decimal" className="input" placeholder="0.00" value={o.perAdult} onChange={(e) => update(i, { perAdult: e.target.value })} />
                </div>
                <div>
                  <label className="label" htmlFor={`pc${i}`}>Per child (NZD)</label>
                  <input id={`pc${i}`} inputMode="decimal" className="input" placeholder="0.00" value={o.perChild} onChange={(e) => update(i, { perChild: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor={`src${i}`}>Supplier source / PNR</label>
                  <input id={`src${i}`} className="input" placeholder="Where you checked this price" value={o.source} onChange={(e) => update(i, { source: e.target.value })} />
                  <FieldError id={`src${i}`} message={optErr(i, "source")} />
                </div>
                <div className="sm:col-span-2 lg:col-span-4">
                  <label className="label" htmlFor={`t${i}`}>Change and cancellation terms (shown to client)</label>
                  <textarea id={`t${i}`} rows={2} className="input" value={o.terms} onChange={(e) => update(i, { terms: e.target.value })} />
                  <FieldError id={`t${i}`} message={optErr(i, "terms")} />
                </div>
              </div>
              <p className="mt-4 text-right text-sm text-ink-soft">
                Total for {adults + children}: <span className="text-lg font-bold text-ink">{formatNZD(total(o) / 100)}</span>
              </p>
            </section>
          ))}

          <button className="btn-secondary" onClick={() => setOptions((xs) => [...xs, { ...emptyOption }])} disabled={options.length >= 4}>
            <Plus className="h-4 w-4" aria-hidden /> Add fare option
          </button>

          <section className="card p-6">
            <SectionTitle action={introIsAi && <AiDraftBadge label="AI draft: check before sending" />}>Message to client</SectionTitle>
            <label htmlFor="intro" className="sr-only">Message to client</label>
            <textarea id="intro" rows={6} className="input" placeholder="Write an intro, or let AI draft one for you to edit." value={intro} onChange={(e) => setIntro(e.target.value)} />
            <button className="btn-secondary mt-3" onClick={draftIntro} disabled={drafting}>
              <Sparkles className="h-4 w-4 text-sun-500" aria-hidden /> {drafting ? "Drafting…" : "Draft with AI"}
            </button>
            <p className="mt-2 text-xs text-muted">The AI only sees the trip title, traveller counts and your fare labels and terms, never passport or contact details.</p>
          </section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-22 xl:self-start">
          <section className="card p-6">
            <SectionTitle>Summary</SectionTitle>
            <ul className="space-y-3 text-sm">
              {options.map((o, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span className="truncate text-ink-soft">{o.label || `Option ${i + 1}`}</span>
                  <span className="font-semibold">{formatNZD(total(o) / 100)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-line pt-3 text-xs text-muted">Deposit {depositPercent}% · quote held for 7 days</p>
          </section>
          {missingSource && (
            <p role="status" className="rounded-xl border border-sun-500/30 bg-sun-50 p-4 text-sm text-sun-700">
              Add a supplier source for every priced option before sending. Check each number against the supplier.
            </p>
          )}
        </aside>
      </div>
    </>
  );
}
