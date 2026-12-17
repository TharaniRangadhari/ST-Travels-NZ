"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ExternalLink, Pencil, Save, X } from "lucide-react";
import { Badge } from "@/components/ui";
import { FieldError, FormAlert } from "@/components/forms";
import { api } from "@/lib/api-client";
import { nzDateTime } from "@/lib/time";
import type { FaqLink } from "@/lib/kb-types";

interface Props {
  faq: { id: string; question: string; answer: string; keywords: string[]; links: FaqLink[]; reviewedBy: string | null; reviewedAt: string | null };
}

export function FaqEditor({ faq }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [question, setQuestion] = useState(faq.question);
  const [answer, setAnswer] = useState(faq.answer);
  const [keywords, setKeywords] = useState(faq.keywords.join(", "));
  const [markReviewed, setMarkReviewed] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await api(`/api/faqs/${faq.id}`, {
      method: "PUT",
      body: { question, answer, keywords: keywords.split(",").map((k) => k.trim()).filter(Boolean), links: faq.links, markReviewed },
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      setFields(res.fields);
      return;
    }
    setEditing(false);
    router.refresh();
  }

  if (editing) {
    return (
      <form onSubmit={save} className="card space-y-3 p-5 shadow-sm">
        {error && <FormAlert>{error}</FormAlert>}
        <div>
          <label className="label" htmlFor={`${faq.id}-q`}>Question</label>
          <input id={`${faq.id}-q`} className="input" value={question} onChange={(e) => setQuestion(e.target.value)} />
          <FieldError id={`${faq.id}-q`} message={fields.question} />
        </div>
        <div>
          <label className="label" htmlFor={`${faq.id}-a`}>Answer</label>
          <textarea id={`${faq.id}-a`} rows={4} className="input" value={answer} onChange={(e) => setAnswer(e.target.value)} />
          <FieldError id={`${faq.id}-a`} message={fields.answer} />
        </div>
        <div>
          <label className="label" htmlFor={`${faq.id}-k`}>Keywords <span className="font-normal text-muted">(comma separated, help the assistant find this answer)</span></label>
          <input id={`${faq.id}-k`} className="input" value={keywords} onChange={(e) => setKeywords(e.target.value)} />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={markReviewed} onChange={(e) => setMarkReviewed(e.target.checked)} />
          Mark as reviewed by me
        </label>
        <div className="flex gap-2">
          <button className="btn-primary" disabled={busy}><Save className="h-4 w-4" aria-hidden /> {busy ? "Saving…" : "Save"}</button>
          <button type="button" className="btn-ghost" onClick={() => { setEditing(false); setQuestion(faq.question); setAnswer(faq.answer); setKeywords(faq.keywords.join(", ")); }}>
            <X className="h-4 w-4" aria-hidden /> Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <article className="card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-semibold">{faq.question}</h3>
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs text-muted">{faq.id}</span>
          {faq.reviewedAt ? <Badge tone="brand">Reviewed by {faq.reviewedBy ?? "an advisor"} · {nzDateTime(faq.reviewedAt)}</Badge> : <Badge tone="sun">Draft</Badge>}
          <button className="btn-ghost px-2 py-1" onClick={() => setEditing(true)} aria-label={`Edit ${faq.question}`}><Pencil className="h-4 w-4" aria-hidden /></button>
        </div>
      </div>
      <p className="mt-2 text-sm text-ink-soft">{faq.answer}</p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
        {faq.keywords.map((k) => <span key={k} className="rounded-full bg-canvas px-2 py-0.5 text-muted ring-1 ring-line">{k}</span>)}
      </div>
      {faq.links.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-3 text-xs">
          {faq.links.map((l) => (
            <a key={l.href} href={l.href} target={l.external ? "_blank" : undefined} rel={l.external ? "noreferrer" : undefined} className="inline-flex items-center gap-1 font-medium text-sky-700 underline">
              {l.label} {l.external && <ExternalLink className="h-3 w-3" aria-hidden />}
            </a>
          ))}
        </div>
      )}
    </article>
  );
}
