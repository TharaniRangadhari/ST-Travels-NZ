"use client";

import { useState } from "react";
import { Check, ExternalLink, Pencil, X } from "lucide-react";
import { AiDraftBadge, Badge, PageHeader } from "@/components/ui";
import { drafts as initial, type Draft } from "@/lib/data";

type Decision = { status: "approved" | "rejected"; at: string; edited: boolean };

export default function ApprovalsPage() {
  const [items, setItems] = useState<Draft[]>(initial);
  const [editing, setEditing] = useState<string | null>(null);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});

  const now = () => new Intl.DateTimeFormat("en-NZ", { dateStyle: "short", timeStyle: "short", timeZone: "Pacific/Auckland" }).format(new Date());

  function decide(d: Draft, status: Decision["status"]) {
    setDecisions((x) => ({ ...x, [d.id]: { status, at: now(), edited: d.body !== initial.find((o) => o.id === d.id)?.body } }));
    setEditing(null);
  }

  return (
    <>
      <PageHeader eyebrow="Advisor workbench" title="Approvals" />
      <p className="-mt-5 mb-6 max-w-2xl text-sm text-ink-soft">
        Nothing the AI writes reaches a client until you approve it. Check every price, date and rule against the linked source.
      </p>

      <div className="space-y-5">
        {items.map((d) => {
          const decision = decisions[d.id];
          return (
            <article key={d.id} className="card overflow-hidden">
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/60 px-6 py-4">
                <div>
                  <p className="font-semibold">{d.kind} for {d.client}</p>
                  <p className="text-xs text-muted">{d.id} · {d.tripId} · {d.reason}</p>
                </div>
                {decision ? (
                  <Badge tone={decision.status === "approved" ? "brand" : "coral"}>
                    {decision.status === "approved" ? "Approved and sent" : "Rejected"} · {decision.at}
                  </Badge>
                ) : (
                  <AiDraftBadge />
                )}
              </header>

              <div className="px-6 py-5">
                {editing === d.id ? (
                  <>
                    <label htmlFor={`body-${d.id}`} className="sr-only">Edit draft</label>
                    <textarea
                      id={`body-${d.id}`}
                      rows={12}
                      className="input font-sans"
                      value={d.body}
                      onChange={(e) => setItems((xs) => xs.map((x) => (x.id === d.id ? { ...x, body: e.target.value } : x)))}
                    />
                  </>
                ) : (
                  <p className="whitespace-pre-line text-[15px] leading-relaxed">{d.body}</p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-muted">Sources:</span>
                  {d.sources.map((s) => (
                    <a key={s.label} href={s.url} className="inline-flex items-center gap-1 font-medium text-ocean-600 underline">
                      {s.label} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    </a>
                  ))}
                </div>
              </div>

              {!decision && (
                <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">
                  <button className="btn-ghost text-coral-600" onClick={() => decide(d, "rejected")}><X className="h-4 w-4" aria-hidden /> Reject</button>
                  <button className="btn-secondary" onClick={() => setEditing(editing === d.id ? null : d.id)}>
                    <Pencil className="h-4 w-4" aria-hidden /> {editing === d.id ? "Done editing" : "Edit"}
                  </button>
                  <button className="btn-primary" onClick={() => decide(d, "approved")}><Check className="h-4 w-4" aria-hidden /> Approve and send</button>
                </footer>
              )}
              {decision && (
                <footer className="border-t border-line px-6 py-3 text-xs text-muted">
                  Audit: {decision.status} by Priya Sharma at {decision.at}{decision.edited ? " · edited before sending" : ""}
                </footer>
              )}
            </article>
          );
        })}
      </div>
    </>
  );
}
