"use client";

import { useState } from "react";
import { FileDown, Plus, Sparkles, Trash2 } from "lucide-react";
import { AiDraftBadge, PageHeader, SectionTitle } from "@/components/ui";
import { cents, formatNZD } from "@/lib/format";

interface Option {
  label: string;
  airline: string;
  perAdult: string;
  perChild: string;
  terms: string;
  source: string;
}

const emptyOption: Option = { label: "", airline: "", perAdult: "", perChild: "", terms: "", source: "" };

export default function QuoteBuilder() {
  const [client, setClient] = useState("Sanjay Patel");
  const [trip, setTrip] = useState("Family to Mumbai for a wedding");
  const [adults, setAdults] = useState(3);
  const [children, setChildren] = useState(2);
  const [options, setOptions] = useState<Option[]>([
    { label: "Option A · Via Singapore", airline: "Singapore Airlines", perAdult: "2189.40", perChild: "1749.00", terms: "Changes $150 pp plus fare difference. Refundable less $300 pp.", source: "" },
    { ...emptyOption },
  ]);
  const [intro, setIntro] = useState("");
  const [drafting, setDrafting] = useState(false);

  const num = (s: string) => (Number.isFinite(parseFloat(s)) ? parseFloat(s) : 0);
  const total = (o: Option) => cents(num(o.perAdult) * adults + num(o.perChild) * children);
  const update = (i: number, patch: Partial<Option>) => setOptions((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  const missingSource = options.some((o) => (o.perAdult || o.perChild) && !o.source.trim());

  function draftIntro() {
    setDrafting(true);
    setTimeout(() => {
      setIntro(
        `Kia ora ${client.split(" ")[0]}, here are ${options.filter((o) => o.label).length} fare options for ${trip.toLowerCase()}. Prices are in NZD for ${adults} adults and ${children} children. Option A has the most generous baggage allowance, which may help with wedding outfits and gifts. Please read the change terms under each option before choosing.`,
      );
      setDrafting(false);
    }, 800);
  }

  return (
    <>
      <PageHeader eyebrow="Advisor workbench" title="Quote builder">
        <button className="btn-primary" disabled={missingSource}>
          <FileDown className="h-4 w-4" aria-hidden /> Approve and send quote
        </button>
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="card grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="label" htmlFor="client">Client</label>
              <input id="client" className="input" value={client} onChange={(e) => setClient(e.target.value)} />
            </div>
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="label" htmlFor="trip">Trip</label>
              <input id="trip" className="input" value={trip} onChange={(e) => setTrip(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="adults">Adults</label>
              <input id="adults" type="number" min={1} className="input" value={adults} onChange={(e) => setAdults(Math.max(1, +e.target.value))} />
            </div>
            <div>
              <label className="label" htmlFor="children">Children</label>
              <input id="children" type="number" min={0} className="input" value={children} onChange={(e) => setChildren(Math.max(0, +e.target.value))} />
            </div>
          </section>

          {options.map((o, i) => (
            <section key={i} className="card p-6">
              <SectionTitle
                action={
                  options.length > 1 && (
                    <button className="btn-ghost px-2 py-1 text-coral-600" onClick={() => setOptions((xs) => xs.filter((_, j) => j !== i))} aria-label={`Remove option ${i + 1}`}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  )
                }
              >
                Fare option {i + 1}
              </SectionTitle>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="label" htmlFor={`l${i}`}>Label</label>
                  <input id={`l${i}`} className="input" placeholder="e.g. Option B · Flexible" value={o.label} onChange={(e) => update(i, { label: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label" htmlFor={`a${i}`}>Airline / supplier</label>
                  <input id={`a${i}`} className="input" value={o.airline} onChange={(e) => update(i, { airline: e.target.value })} />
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
                </div>
                <div className="sm:col-span-2 lg:col-span-4">
                  <label className="label" htmlFor={`t${i}`}>Change and cancellation terms (shown to client)</label>
                  <textarea id={`t${i}`} rows={2} className="input" value={o.terms} onChange={(e) => update(i, { terms: e.target.value })} />
                </div>
              </div>
              <p className="mt-4 text-right text-sm text-ink-soft">
                Total for {adults + children}: <span className="text-lg font-bold text-ink">{formatNZD(total(o))}</span>
              </p>
            </section>
          ))}

          <button className="btn-secondary" onClick={() => setOptions((xs) => [...xs, { ...emptyOption }])} disabled={options.length >= 4}>
            <Plus className="h-4 w-4" aria-hidden /> Add fare option
          </button>

          <section className="card p-6">
            <SectionTitle action={intro && <AiDraftBadge label="AI draft" />}>Message to client</SectionTitle>
            <label htmlFor="intro" className="sr-only">Message to client</label>
            <textarea id="intro" rows={5} className="input" placeholder="Write an intro, or let AI draft one for you to edit." value={intro} onChange={(e) => setIntro(e.target.value)} />
            <button className="btn-secondary mt-3" onClick={draftIntro} disabled={drafting}>
              <Sparkles className="h-4 w-4 text-sun-500" aria-hidden /> {drafting ? "Drafting…" : "Draft with AI"}
            </button>
            <p className="mt-2 text-xs text-muted">The AI only sees the trip summary and your fare options, never passport details.</p>
          </section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-22 xl:self-start">
          <section className="card p-6">
            <SectionTitle>Summary</SectionTitle>
            <ul className="space-y-3 text-sm">
              {options.map((o, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span className="truncate text-ink-soft">{o.label || `Option ${i + 1}`}</span>
                  <span className="font-semibold">{formatNZD(total(o))}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-line pt-3 text-xs text-muted">Deposit 20% · quote held for 7 days</p>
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
