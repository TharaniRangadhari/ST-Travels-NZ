"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ExternalLink, Pencil, Plus, Save, X } from "lucide-react";
import { Badge } from "@/components/ui";
import { FieldError, FormAlert, errorProps } from "@/components/forms";
import { api } from "@/lib/api-client";
import type { PlanQuestion } from "@/lib/plan-types";
import { nzDateTime } from "@/lib/time";

// Days are edited one per line as "Day 1: plan", sources as "Label | https://…".
const daysToText = (q?: PlanQuestion) => (q?.days ?? []).map((d) => `${d.day}: ${d.plan}`).join("\n");
const sourcesToText = (q?: PlanQuestion) => (q?.sources ?? []).map((s) => `${s.label} | ${s.url}`).join("\n");
const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);

function parseDays(s: string) {
  return lines(s).map((l) => {
    const i = l.indexOf(":");
    return i > 0 ? { day: l.slice(0, i).trim(), plan: l.slice(i + 1).trim() } : { day: "", plan: l };
  });
}
function parseSources(s: string) {
  return lines(s).map((l) => {
    const [label, url = ""] = l.split("|").map((p) => p.trim());
    return { label, url };
  });
}

/** Maps "days.2.plan" style server errors onto the field that holds them. */
function fieldFor(key: string) {
  return key.split(".")[0];
}

export function PlanQuestionEditor({ question, startOpen = false }: { question?: PlanQuestion; startOpen?: boolean }) {
  const router = useRouter();
  const id = question?.id ?? "new";
  const [editing, setEditing] = useState(startOpen);
  const [label, setLabel] = useState(question?.label ?? "");
  const [text, setText] = useState(question?.question ?? "");
  const [answer, setAnswer] = useState(question?.text ?? "");
  const [days, setDays] = useState(daysToText(question));
  const [estimate, setEstimate] = useState(question?.estimate ?? "");
  const [sources, setSources] = useState(sourcesToText(question));
  const [keywords, setKeywords] = useState(question?.keywords.join(", ") ?? "");
  const [featured, setFeatured] = useState(question?.featured ?? false);
  const [active, setActive] = useState(question?.active ?? true);
  const [markReviewed, setMarkReviewed] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});

  function reset() {
    setLabel(question?.label ?? ""); setText(question?.question ?? ""); setAnswer(question?.text ?? ""); setDays(daysToText(question));
    setEstimate(question?.estimate ?? ""); setSources(sourcesToText(question)); setKeywords(question?.keywords.join(", ") ?? "");
    setFeatured(question?.featured ?? false); setActive(question?.active ?? true); setError(""); setFields({});
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const body = {
      label, question: text, text: answer, days: parseDays(days), estimate, sources: parseSources(sources),
      keywords: keywords.split(",").map((k) => k.trim()).filter(Boolean), featured, active, markReviewed,
    };
    const res = question
      ? await api(`/api/plan/questions/${question.id}`, { method: "PUT", body })
      : await api("/api/plan/questions", { body });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      setFields(Object.fromEntries(Object.entries(res.fields).map(([k, v]) => [fieldFor(k), v])));
      return;
    }
    if (question) setEditing(false);
    else { reset(); setEditing(false); }
    router.refresh();
  }

  if (!editing) {
    if (!question) {
      return (
        <button className="btn-primary" onClick={() => setEditing(true)}>
          <Plus className="h-4 w-4" aria-hidden /> Add a question
        </button>
      );
    }
    return (
      <article className={`card p-5 shadow-sm ${question.active ? "" : "border-dashed bg-canvas"}`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-violet-700">{question.label}</p>
            <h3 className="font-semibold">{question.question}</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {question.featured && <Badge tone="ocean">Starter button</Badge>}
            {!question.active && <Badge tone="neutral">Not in use</Badge>}
            {question.reviewedAt ? <Badge tone="brand">Reviewed by {question.reviewedBy ?? "an advisor"} · {nzDateTime(question.reviewedAt)}</Badge> : <Badge tone="sun">Not reviewed</Badge>}
            <button className="btn-ghost px-2 py-1" onClick={() => setEditing(true)} aria-label={`Edit ${question.question}`}><Pencil className="h-4 w-4" aria-hidden /></button>
          </div>
        </div>
        <p className="mt-2 text-sm text-ink-soft">{question.text}</p>
        {question.days.length > 0 && (
          <ol className="mt-2 space-y-0.5 text-sm text-ink-soft">
            {question.days.map((d) => <li key={d.day}><span className="font-semibold text-ink">{d.day}:</span> {d.plan}</li>)}
          </ol>
        )}
        {question.estimate && <p className="mt-2 text-sm italic text-ink-soft">{question.estimate}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
          {question.keywords.map((k) => <span key={k} className="rounded-full bg-canvas px-2 py-0.5 text-muted ring-1 ring-line">{k}</span>)}
          {question.sources.map((s) => (
            <a key={s.url + s.label} href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-sky-700 underline">
              {s.label} <ExternalLink className="h-3 w-3" aria-hidden />
            </a>
          ))}
        </div>
      </article>
    );
  }

  const f = (name: string) => `${id}-${name}`;
  return (
    <form onSubmit={save} className="card space-y-3 p-5 shadow-sm" aria-label={question ? `Edit ${question.question}` : "New question"}>
      {error && <FormAlert>{error}</FormAlert>}
      <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
        <div>
          <label className="label" htmlFor={f("label")}>Label</label>
          <input id={f("label")} className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Family holiday" {...errorProps(f("label"), fields.label)} />
          <FieldError id={f("label")} message={fields.label} />
        </div>
        <div>
          <label className="label" htmlFor={f("q")}>Question</label>
          <input id={f("q")} className="input" value={text} onChange={(e) => setText(e.target.value)} {...errorProps(f("q"), fields.question)} />
          <FieldError id={f("q")} message={fields.question} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor={f("a")}>Answer</label>
        <textarea id={f("a")} rows={3} className="input" value={answer} onChange={(e) => setAnswer(e.target.value)} {...errorProps(f("a"), fields.text)} />
        <FieldError id={f("a")} message={fields.text} />
      </div>
      <div>
        <label className="label" htmlFor={f("d")}>Day-by-day plan <span className="font-normal text-muted">(one per line, e.g. &quot;Day 2–4: Theme parks&quot;; leave empty for a rules question)</span></label>
        <textarea id={f("d")} rows={5} className="input font-mono text-sm" value={days} onChange={(e) => setDays(e.target.value)} {...errorProps(f("d"), fields.days)} />
        <FieldError id={f("d")} message={fields.days} />
      </div>
      <div>
        <label className="label" htmlFor={f("e")}>Budget note <span className="font-normal text-muted">(optional; never a price as fact)</span></label>
        <input id={f("e")} className="input" value={estimate} onChange={(e) => setEstimate(e.target.value)} {...errorProps(f("e"), fields.estimate)} />
        <FieldError id={f("e")} message={fields.estimate} />
      </div>
      <div>
        <label className="label" htmlFor={f("s")}>Official sources <span className="font-normal text-muted">(one per line: Label | https://…)</span></label>
        <textarea id={f("s")} rows={2} className="input font-mono text-sm" value={sources} onChange={(e) => setSources(e.target.value)} {...errorProps(f("s"), fields.sources)} />
        <FieldError id={f("s")} message={fields.sources} />
      </div>
      <div>
        <label className="label" htmlFor={f("k")}>Keywords <span className="font-normal text-muted">(comma separated; help match typed questions)</span></label>
        <input id={f("k")} className="input" value={keywords} onChange={(e) => setKeywords(e.target.value)} {...errorProps(f("k"), fields.keywords)} />
        <FieldError id={f("k")} message={fields.keywords} />
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={featured} onChange={(e) => setFeatured(e.target.checked)} /> Show as a starter button</label>
        <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={active} onChange={(e) => setActive(e.target.checked)} /> In use</label>
        <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={markReviewed} onChange={(e) => setMarkReviewed(e.target.checked)} /> Mark as reviewed by me</label>
      </div>
      <div className="flex gap-2">
        <button className="btn-primary" disabled={busy}><Save className="h-4 w-4" aria-hidden /> {busy ? "Saving…" : question ? "Save" : "Add question"}</button>
        <button type="button" className="btn-ghost" onClick={() => { reset(); setEditing(false); }}>
          <X className="h-4 w-4" aria-hidden /> Cancel
        </button>
      </div>
    </form>
  );
}
