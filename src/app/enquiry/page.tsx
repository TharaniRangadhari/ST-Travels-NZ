"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, Clock, Mail, Plus, Send, Trash2, UserCheck } from "lucide-react";
import { PageHero } from "@/components/ui";
import { FormAlert } from "@/components/forms";
import { api } from "@/lib/api-client";
import { formatDate, formatNZD, monthsBetween } from "@/lib/format";
import { readQuotePrefill, SOURCE_LABEL, todayNZ, type QuoteSource } from "@/lib/quote-link";
import { emailSchema } from "@/lib/validation";
import type { SessionUser } from "@/lib/types";

interface TravellerForm {
  givenNames: string;
  surname: string;
  dob: string;
  passportExpiry: string;
  matchesPassport: boolean;
}

const blank: TravellerForm = { givenNames: "", surname: "", dob: "", passportExpiry: "", matchesPassport: false };

/** Maps an API field path (e.g. "travellers.0.surname") to the id of the input it belongs to. */
function fieldId(path: string) {
  const t = /^travellers\.(\d+)\.(givenNames|surname|dob|passportExpiry|matchesPassport)$/.exec(path);
  if (t) return { givenNames: "g", surname: "s", dob: "d", passportExpiry: "p", matchesPassport: "m" }[t[2]]! + t[1];
  return ({ destination: "dest", depart: "depart", ret: "ret", budget: "budget", notes: "notes", "contact.name": "cname", "contact.email": "cemail", "contact.phone": "cphone" } as Record<string, string>)[path] ?? "dest";
}

export default function EnquiryPage() {
  const [destination, setDestination] = useState("");
  const [depart, setDepart] = useState("");
  const [ret, setRet] = useState("");
  const [budget, setBudget] = useState("");
  const [notes, setNotes] = useState("");
  const [contact, setContact] = useState({ name: "", email: "", phone: "" });
  const [travellers, setTravellers] = useState<TravellerForm[]>([{ ...blank }]);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [serverErrors, setServerErrors] = useState<{ field: string; msg: string }[]>([]);
  const [serverMessage, setServerMessage] = useState("");
  const [source, setSource] = useState<QuoteSource | undefined>();
  const [tried, setTried] = useState(false);
  const [prefilled, setPrefilled] = useState(false);
  const [today, setToday] = useState("");
  const alertRef = useRef<HTMLDivElement>(null);

  // Carry over what the visitor already searched for or planned, so they don't type it twice.
  useEffect(() => {
    setToday(todayNZ());
    const p = readQuotePrefill(window.location.search);
    if (p.to) setDestination(p.to);
    if (p.depart) setDepart(p.depart);
    if (p.ret) setRet(p.ret);
    if (p.notes) setNotes(p.notes);
    const pax = (p.adults ?? 0) + (p.children ?? 0);
    if (pax > 1) setTravellers(Array.from({ length: pax }, () => ({ ...blank })));
    if (p.to || p.depart || p.notes) setPrefilled(true);
    setSource(p.source);
    // Signed-in clients don't need to type their contact details again.
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then(({ user }: { user: SessionUser | null }) => {
        if (user?.role === "client") setContact((c) => ({ ...c, name: c.name || user.name, email: c.email || user.email }));
      })
      .catch(() => {});
  }, []);

  const update = (i: number, patch: Partial<TravellerForm>) => setTravellers((t) => t.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  // Each problem points at the field to fix, so the list can jump straight to it.
  const errors: { field: string; msg: string }[] = [];
  if (!destination) errors.push({ field: "dest", msg: "Where would you like to go?" });
  if (!depart || !ret) errors.push({ field: !depart ? "depart" : "ret", msg: "Add your travel dates." });
  if (depart && today && depart < today) errors.push({ field: "depart", msg: "The departure date is in the past." });
  if (depart && ret && ret < depart) errors.push({ field: "ret", msg: "Return date is before the departure date." });
  if (!contact.name) errors.push({ field: "cname", msg: "Add your name." });
  if (!emailSchema.safeParse(contact.email).success) errors.push({ field: "cemail", msg: contact.email ? "Check your email address." : "Add your email." });
  travellers.forEach((t, i) => {
    if (!t.givenNames || !t.surname) errors.push({ field: !t.givenNames ? `g${i}` : `s${i}`, msg: `Traveller ${i + 1}: add names exactly as on the passport.` });
    if (!t.matchesPassport) errors.push({ field: `m${i}`, msg: `Traveller ${i + 1}: confirm the names match the passport exactly.` });
  });
  // Server-side problems (if the browser checks were bypassed or a rule differs) are shown the same way.
  if (errors.length === 0) errors.push(...serverErrors);
  const bad = (field: string) => tried && errors.some((e) => e.field === field);
  const jump = (field: string) => document.getElementById(field)?.focus();

  const nights = depart && ret && ret >= depart ? Math.round((Date.parse(ret) - Date.parse(depart)) / 86400000) : null;
  const budgetNum = Number(budget.replace(/[^0-9.]/g, ""));
  const summary: [string, string][] = [
    ["Destination", destination || "—"],
    ["Dates", depart && ret ? `${formatDate(depart)} – ${formatDate(ret)}` : "—"],
    ["Length", nights !== null ? `${nights} night${nights === 1 ? "" : "s"}` : "—"],
    ["Travellers", String(travellers.length)],
    ["Budget", budgetNum > 0 ? formatNZD(budgetNum) : "—"],
  ];

  async function send() {
    setSending(true);
    setServerMessage("");
    const budgetValue = Math.round(budgetNum);
    const res = await api<{ id: string }>("/api/enquiries", {
      body: {
        destination,
        depart,
        ret,
        budget: budgetValue > 0 ? budgetValue : null,
        notes,
        contact,
        travellers,
        source: source ? SOURCE_LABEL[source] : "Enquiry form",
      },
    });
    setSending(false);
    if (res.ok) {
      setSubmitted(res.data.id);
      window.scrollTo({ top: 0 });
      return;
    }
    setServerErrors(Object.entries(res.fields).map(([path, msg]) => ({ field: fieldId(path), msg })));
    setServerMessage(Object.keys(res.fields).length ? "" : res.error);
    requestAnimationFrame(() => alertRef.current?.focus());
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-xl shadow-teal-600/30"><CheckCircle2 className="h-10 w-10" aria-hidden /></span>
        <h1 className="mt-4 text-2xl font-bold">Thanks, {contact.name.split(" ")[0]}. We&apos;ve got your enquiry.</h1>
        <p className="mt-2 text-ink-soft">Your reference is <strong>{submitted}</strong>. An ST advisor will send your quote within one working day, and we&apos;ve emailed a copy to {contact.email}.</p>
        <p className="mt-2 text-sm text-ink-soft">Your quote will appear in My trips when you sign in with this email.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/trips" className="btn-primary">Go to My trips</Link>
          <Link href={`/signup?next=/trips`} className="btn-secondary">Create an account</Link>
        </div>
      </div>
    );
  }

  return (
    <>
    <PageHero eyebrow="Get a quote" title="Tell us about your trip" subtitle="Share the basics and an ST advisor will send real prices in NZD within one working day." tone="sunset" />
    <div className="mx-auto max-w-7xl px-4 pb-8 pt-5 sm:px-6">
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          setServerErrors([]);
          const clientErrors = errors.filter((x) => !serverErrors.includes(x));
          if (clientErrors.length === 0) {
            void send();
          } else {
            // The Send button sits in the sidebar, so bring the problem list into view.
            requestAnimationFrame(() => {
              alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
              alertRef.current?.focus({ preventScroll: true });
            });
          }
        }}
        className="grid items-start gap-5 lg:grid-cols-[1fr_320px]"
      >
        <div className="min-w-0 space-y-5">
        {serverMessage && <div ref={alertRef} tabIndex={-1} className="outline-none"><FormAlert>{serverMessage}</FormAlert></div>}
        {tried && errors.length > 0 && (
          <div ref={alertRef} tabIndex={-1} role="alert" className="rounded-xl border border-coral-600/30 bg-coral-50 p-4 text-sm text-coral-600 outline-none">
            <p className="font-semibold">Please fix {errors.length === 1 ? "this" : `these ${errors.length} things`}:</p>
            <ul className="mt-1 list-disc pl-5">
              {errors.map((e) => (
                <li key={e.field + e.msg}>
                  <button type="button" onClick={() => jump(e.field)} className="text-left underline-offset-2 hover:underline">{e.msg}</button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {prefilled && !tried && (
          <p className="flex items-start gap-2 rounded-xl bg-sky-50 p-3 text-sm text-sky-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            We&apos;ve filled in what you searched for. Check it, then add the travellers and your contact details.
          </p>
        )}

        <fieldset className="card space-y-4 border-t-4 border-t-orange-500 p-5 shadow-sm">
          <legend className="flex items-center gap-2 px-1 text-base font-bold"><span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-orange-500 to-rose-500 text-xs font-bold text-white shadow">1</span> The trip</legend>
          <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-5">
            <div className="sm:col-span-3 xl:col-span-2">
              <label className="label" htmlFor="dest">Destination</label>
              <input id="dest" aria-invalid={bad("dest")} className="input" placeholder="e.g. Queenstown, or Gold Coast, Australia" value={destination} onChange={(e) => setDestination(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="depart">Depart</label>
              <input id="depart" type="date" aria-invalid={bad("depart")} className="input" min={today || undefined} value={depart} onChange={(e) => setDepart(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="ret">Return</label>
              <input id="ret" type="date" aria-invalid={bad("ret")} className="input" min={depart || today || undefined} value={ret} onChange={(e) => setRet(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="budget">Budget (NZD)</label>
              <input id="budget" inputMode="numeric" className="input" placeholder="6,000" value={budget} onChange={(e) => setBudget(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="notes">Anything else? <span className="font-normal text-muted">(optional)</span></label>
            <textarea id="notes" rows={2} className="input" placeholder="Seat needs, celebrations, visiting family, flexibility on dates…" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </fieldset>

        <fieldset className="card space-y-4 border-t-4 border-t-sky-600 p-5 shadow-sm">
          <legend className="flex items-center gap-2 px-1 text-base font-bold"><span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-sky-600 to-teal-600 text-xs font-bold text-white shadow">2</span> Travellers</legend>
          <p className="-mt-2 text-sm text-ink-soft">
            Enter names <strong>exactly as they appear on each passport</strong>, including middle names, hyphens and macrons. We don&apos;t need passport numbers yet.
          </p>
          {travellers.map((t, i) => {
            const months = t.passportExpiry && ret ? monthsBetween(ret, t.passportExpiry) : null;
            return (
              <div key={i} className="rounded-xl border border-sky-100 bg-sky-50/50 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="font-medium">Traveller {i + 1}</p>
                  {travellers.length > 1 && (
                    <button type="button" className="btn-ghost px-2 py-1 text-coral-600" onClick={() => setTravellers((x) => x.filter((_, j) => j !== i))} aria-label={`Remove traveller ${i + 1}`}>
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  )}
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div>
                    <label className="label" htmlFor={`g${i}`}>Given names</label>
                    <input id={`g${i}`} aria-invalid={bad(`g${i}`)} autoComplete="given-name" className="input" placeholder="e.g. Kōwhai Mere" value={t.givenNames} onChange={(e) => update(i, { givenNames: e.target.value, matchesPassport: false })} />
                  </div>
                  <div>
                    <label className="label" htmlFor={`s${i}`}>Surname</label>
                    <input id={`s${i}`} aria-invalid={bad(`s${i}`)} autoComplete="family-name" className="input" placeholder="e.g. Ngata-Brown" value={t.surname} onChange={(e) => update(i, { surname: e.target.value, matchesPassport: false })} />
                  </div>
                  <div>
                    <label className="label" htmlFor={`d${i}`}>Date of birth</label>
                    <input id={`d${i}`} type="date" className="input" value={t.dob} onChange={(e) => update(i, { dob: e.target.value })} />
                  </div>
                  <div>
                    <label className="label" htmlFor={`p${i}`}>Passport expiry</label>
                    <input id={`p${i}`} type="date" className="input" value={t.passportExpiry} onChange={(e) => update(i, { passportExpiry: e.target.value })} />
                  </div>
                </div>
                {months !== null && months < 6 && (
                  <p className="mt-3 flex items-start gap-2 rounded-lg bg-sun-50 p-3 text-sm text-sun-700">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                    This passport expires {months < 0 ? "before you return" : `${months} month${months === 1 ? "" : "s"} after you return`}. Many countries need 6 months&apos; validity. Your advisor will confirm the rule for your destination.
                  </p>
                )}
                <label className="mt-3 flex items-start gap-2 text-sm">
                  <input id={`m${i}`} type="checkbox" aria-invalid={bad(`m${i}`)} className="mt-0.5 h-4 w-4 accent-brand-600" checked={t.matchesPassport} onChange={(e) => update(i, { matchesPassport: e.target.checked })} />
                  I&apos;ve checked these names match the passport exactly.
                </label>
              </div>
            );
          })}
          <button type="button" className="btn-secondary" onClick={() => setTravellers((t) => [...t, { ...blank }])}>
            <Plus className="h-4 w-4" aria-hidden /> Add traveller
          </button>
        </fieldset>

        <fieldset className="card grid gap-4 border-t-4 border-t-violet-600 p-5 shadow-sm sm:grid-cols-3">
          <legend className="flex items-center gap-2 px-1 text-base font-bold"><span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 text-xs font-bold text-white shadow">3</span> Your contact details</legend>
          <div>
            <label className="label" htmlFor="cname">Name</label>
            <input id="cname" aria-invalid={bad("cname")} className="input" autoComplete="name" value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="cemail">Email</label>
            <input id="cemail" type="email" aria-invalid={bad("cemail")} className="input" autoComplete="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="cphone">Phone <span className="font-normal text-muted">(optional)</span></label>
            <input id="cphone" type="tel" className="input" autoComplete="tel" placeholder="021 123 4567" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />
          </div>
        </fieldset>

        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="card p-5">
            <h2 className="font-semibold">Your enquiry</h2>
            <dl className="mt-3 divide-y divide-line text-sm">
              {summary.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 py-2">
                  <dt className="text-muted">{k}</dt>
                  <dd className="min-w-0 truncate text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <button className="btn-primary mt-4 w-full py-3" disabled={sending}>
              <Send className="h-4 w-4" aria-hidden /> {sending ? "Sending…" : "Send enquiry"}
            </button>
            <p className="mt-3 text-xs text-muted">We handle your details under the NZ Privacy Act 2020. See our <Link href="/legal#privacy" className="underline">privacy policy</Link>.</p>
          </div>
          <div className="card p-5">
            <h2 className="mb-3 font-semibold">What happens next</h2>
            <ol className="space-y-3 text-sm text-ink-soft">
              <li className="flex gap-2.5"><UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" aria-hidden /> An ST advisor reads your enquiry and checks live fares.</li>
              <li className="flex gap-2.5"><Clock className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" aria-hidden /> You get a quote in NZD within one working day.</li>
              <li className="flex gap-2.5"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" aria-hidden /> Nothing is booked or charged until you say yes.</li>
            </ol>
          </div>
        </aside>
      </form>
    </div>
    </>
  );
}
