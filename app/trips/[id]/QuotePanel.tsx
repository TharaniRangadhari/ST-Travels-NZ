"use client";

import { useState } from "react";
import { CheckCircle2, CreditCard, XCircle } from "lucide-react";
import { ApprovedBadge, Badge, SectionTitle } from "@/components/ui";
import type { Trip } from "@/lib/data";
import { cents, formatDate, formatNZD } from "@/lib/format";

type PayState = "idle" | "processing" | "success" | "failed";

export function QuotePanel({ trip }: { trip: Trip }) {
  const quote = trip.quote!;
  const [selected, setSelected] = useState<string | null>(null);
  const [ack, setAck] = useState(false);
  const [pay, setPay] = useState<PayState>("idle");

  const total = (id: string) => {
    const o = quote.options.find((x) => x.id === id)!;
    return cents(o.perAdult * trip.adults + o.perChild * trip.children);
  };
  const option = quote.options.find((o) => o.id === selected);
  const deposit = selected ? cents((total(selected) * quote.depositPercent) / 100) : 0;

  // Prototype only: "fail" simulates a declined test card.
  function payDeposit(outcome: "success" | "failed") {
    if (pay === "processing" || pay === "success") return; // guard against double charge
    setPay("processing");
    setTimeout(() => setPay(outcome), 1100);
  }

  return (
    <section className="card p-6">
      <SectionTitle action={<ApprovedBadge by={quote.approvedBy} />}>Your quote</SectionTitle>
      <p className="-mt-1 mb-4 text-sm text-ink-soft">
        {trip.adults} adults, {trip.children} children · prices in NZD, held until {formatDate("2026-12-10")}
      </p>

      <fieldset disabled={pay === "success"}>
        <legend className="sr-only">Choose a fare option</legend>
        <div className="grid gap-3 md:grid-cols-3">
          {quote.options.map((o) => (
            <label
              key={o.id}
              className={`cursor-pointer rounded-xl border-2 p-4 transition ${selected === o.id ? "border-brand-500 bg-brand-50" : "border-line hover:border-brand-100"}`}
            >
              <input type="radio" name="fare" className="sr-only" checked={selected === o.id} onChange={() => { setSelected(o.id); setAck(false); setPay("idle"); }} />
              <p className="text-sm font-semibold">{o.label}</p>
              <p className="text-xs text-muted">{o.airline}</p>
              <p className="mt-3 text-2xl font-bold">{formatNZD(total(o.id))}</p>
              <p className="text-xs text-ink-soft">
                {formatNZD(o.perAdult)} / adult · {formatNZD(o.perChild)} / child
              </p>
            </label>
          ))}
        </div>
      </fieldset>

      {option && (
        <div className="mt-5 space-y-4 rounded-xl bg-canvas p-5">
          <div>
            <p className="text-sm font-semibold">Supplier change and cancellation terms</p>
            <p className="mt-1 text-sm text-ink-soft">{option.terms}</p>
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" checked={ack} disabled={pay === "success"} onChange={(e) => setAck(e.target.checked)} />
            I&apos;ve read these terms and ST Travels NZ&apos;s booking terms.
          </label>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
            <div>
              <p className="text-sm text-ink-soft">Deposit ({quote.depositPercent}%)</p>
              <p className="text-2xl font-bold">{formatNZD(deposit)}</p>
            </div>
            {pay !== "success" && (
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="ocean">Test mode</Badge>
                <button className="btn-primary" disabled={!ack || pay === "processing"} onClick={() => payDeposit("success")}>
                  <CreditCard className="h-4 w-4" aria-hidden /> {pay === "processing" ? "Processing…" : "Pay deposit"}
                </button>
                <button className="btn-secondary text-xs" disabled={!ack || pay === "processing"} onClick={() => payDeposit("failed")}>
                  Try a declined card
                </button>
              </div>
            )}
          </div>

          {pay === "success" && (
            <p role="status" className="flex items-start gap-2 rounded-lg bg-brand-50 p-3 text-sm text-brand-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              Deposit of {formatNZD(deposit)} received. Receipt RCPT-TEST-0001 has been emailed. Priya will now confirm your booking.
            </p>
          )}
          {pay === "failed" && (
            <p role="alert" className="flex items-start gap-2 rounded-lg bg-coral-50 p-3 text-sm text-coral-600">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              Your card was declined and you have not been charged. Your booking is still unpaid. Please try another card.
            </p>
          )}
          <p className="text-xs text-muted">Card details are entered on the payment provider&apos;s secure page. ST Travels NZ never stores your card number.</p>
        </div>
      )}
    </section>
  );
}
