"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CheckCircle2, CreditCard, XCircle } from "lucide-react";
import { ApprovedBadge, Badge, SectionTitle } from "@/components/ui";
import { api, idempotencyKey } from "@/lib/api-client";
import { formatDate, formatNZD } from "@/lib/format";
import type { Quote } from "@/lib/types";

type PayState = { kind: "idle" } | { kind: "processing" } | { kind: "success"; receipt: string; amountCents: number } | { kind: "failed"; message: string };

const dollars = (cents: number) => formatNZD(cents / 100);

interface Props {
  tripId: string;
  adults: number;
  children: number;
  quote: Quote;
  canPay: boolean;
  testMode: boolean;
  advisorFirst: string;
}

export function QuotePanel({ tripId, adults, children, quote, canPay, testMode, advisorFirst }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(quote.paid?.optionId ?? null);
  const [ack, setAck] = useState(false);
  const [pay, setPay] = useState<PayState>(quote.paid ? { kind: "success", receipt: quote.paid.receipt, amountCents: quote.paid.amountCents } : { kind: "idle" });
  // One key per attempt: a double-click or network retry reuses it and can't charge twice.
  const attemptKey = useRef<string | null>(null);

  const total = (id: string) => {
    const o = quote.options.find((x) => x.id === id)!;
    return o.perAdultCents * adults + o.perChildCents * children;
  };
  const option = quote.options.find((o) => o.id === selected);
  // Shown for information only: the server works out the amount it charges.
  const deposit = selected ? Math.round((total(selected) * quote.depositPercent) / 100) : 0;
  const paid = pay.kind === "success";
  const expired = quote.heldUntil < new Date().toISOString().slice(0, 10);

  async function payDeposit(testOutcome: "success" | "declined") {
    if (!selected || pay.kind === "processing" || paid) return;
    attemptKey.current ??= idempotencyKey();
    setPay({ kind: "processing" });
    const res = await api<{ status: "succeeded" | "declined"; receipt: string; amountCents: number }>(`/api/trips/${tripId}/deposit`, {
      body: { optionId: selected, acceptTerms: ack, idempotencyKey: attemptKey.current, testOutcome },
    });
    if (res.ok) {
      setPay({ kind: "success", receipt: res.data.receipt, amountCents: res.data.amountCents });
      router.refresh();
      return;
    }
    attemptKey.current = null; // a declined or failed attempt can be retried with a new key
    setPay({ kind: "failed", message: res.status === 402 ? "Your card was declined and you have not been charged. Your booking is still unpaid. Please try another card." : res.error });
  }

  return (
    <section className="card p-6" aria-labelledby="quote-heading">
      <SectionTitle action={<ApprovedBadge by={quote.approvedBy} />}><span id="quote-heading">Your quote</span></SectionTitle>
      <p className="-mt-1 mb-4 text-sm text-ink-soft">
        {adults} adult{adults === 1 ? "" : "s"}{children ? `, ${children} child${children === 1 ? "" : "ren"}` : ""} · prices in NZD, held until {formatDate(quote.heldUntil)}
      </p>
      {quote.intro && <p className="mb-4 whitespace-pre-line text-sm">{quote.intro}</p>}
      {expired && !paid && (
        <p role="status" className="mb-4 rounded-lg bg-sun-50 p-3 text-sm text-sun-700">These prices have expired. {advisorFirst} will send you updated prices.</p>
      )}

      <fieldset disabled={paid || expired || !canPay}>
        <legend className="sr-only">Choose a fare option</legend>
        <div className="grid gap-3 md:grid-cols-3">
          {quote.options.map((o) => (
            <label key={o.id} className={`cursor-pointer rounded-xl border-2 p-4 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-crimson-500 ${selected === o.id ? "border-brand-500 bg-brand-50" : "border-line hover:border-brand-100"}`}>
              <input type="radio" name="fare" className="sr-only" checked={selected === o.id} onChange={() => { setSelected(o.id); setAck(false); setPay({ kind: "idle" }); attemptKey.current = null; }} />
              <p className="text-sm font-semibold">{o.label}</p>
              <p className="text-xs text-muted">{o.airline}</p>
              <p className="mt-3 text-2xl font-bold">{dollars(total(o.id))}</p>
              <p className="text-xs text-ink-soft">{dollars(o.perAdultCents)} / adult{children ? ` · ${dollars(o.perChildCents)} / child` : ""}</p>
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
          {!paid && canPay && (
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" checked={ack} onChange={(e) => setAck(e.target.checked)} />
              <span>I&apos;ve read these terms and ST Travels NZ&apos;s <a href="/legal#terms" className="underline">booking terms</a>.</span>
            </label>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
            <div>
              <p className="text-sm text-ink-soft">Deposit ({quote.depositPercent}%)</p>
              <p className="text-2xl font-bold">{dollars(paid ? pay.amountCents : deposit)}</p>
            </div>
            {!paid && canPay && !expired && (
              <div className="flex flex-wrap items-center gap-2">
                {testMode && <Badge tone="ocean">Test mode: no money moves</Badge>}
                <button className="btn-primary" disabled={!ack || pay.kind === "processing"} onClick={() => payDeposit("success")}>
                  <CreditCard className="h-4 w-4" aria-hidden /> {pay.kind === "processing" ? "Processing…" : "Pay deposit"}
                </button>
                {testMode && (
                  <button className="btn-secondary text-xs" disabled={!ack || pay.kind === "processing"} onClick={() => payDeposit("declined")}>
                    Try a declined card
                  </button>
                )}
              </div>
            )}
          </div>

          {pay.kind === "success" && (
            <p role="status" className="flex items-start gap-2 rounded-lg bg-brand-50 p-3 text-sm text-brand-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              Deposit of {dollars(pay.amountCents)} received. Receipt {pay.receipt} has been emailed. {advisorFirst} will now confirm your booking.
            </p>
          )}
          {pay.kind === "failed" && (
            <p role="alert" className="flex items-start gap-2 rounded-lg bg-coral-50 p-3 text-sm text-coral-600">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {pay.message}
            </p>
          )}
          <p className="text-xs text-muted">Card details are entered on the payment provider&apos;s secure page. ST Travels NZ never stores your card number.</p>
        </div>
      )}
    </section>
  );
}
