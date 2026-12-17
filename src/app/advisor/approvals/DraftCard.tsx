"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, ExternalLink, Pencil, X } from "lucide-react";
import { AiDraftBadge, Badge } from "@/components/ui";
import { FormAlert } from "@/components/forms";
import { api } from "@/lib/api-client";
import { nzDateTime } from "@/lib/time";
import type { Draft } from "@/lib/types";

export function DraftCard({ draft }: { draft: Draft }) {
  const router = useRouter();
  const [body, setBody] = useState(draft.body);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const decided = draft.status !== "pending";
  // Client messages are emailed on approval; other drafts are approved for use in a quote.
  const sends = draft.kind === "Client message" && !!draft.tripId;

  async function decide(decision: "approved" | "rejected") {
    setBusy(true);
    setError("");
    const res = await api(`/api/drafts/${draft.id}`, { method: "PATCH", body: { decision, body } });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setEditing(false);
    router.refresh();
  }

  return (
    <article className="card overflow-hidden" aria-labelledby={`${draft.id}-title`}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-canvas/60 px-6 py-4">
        <div>
          <p id={`${draft.id}-title`} className="font-semibold">{draft.kind} for {draft.clientName}</p>
          <p className="text-xs text-muted">{draft.id}{draft.tripId ? ` · ${draft.tripId}` : ""} · {draft.reason}</p>
        </div>
        {decided ? (
          <Badge tone={draft.status === "approved" ? "brand" : "coral"}>
            {draft.status === "approved" ? (sends ? "Approved and sent" : "Approved") : "Rejected"} · {draft.decidedAt && nzDateTime(draft.decidedAt)}
          </Badge>
        ) : (
          <AiDraftBadge />
        )}
      </header>

      <div className="px-6 py-5">
        {editing ? (
          <>
            <label htmlFor={`body-${draft.id}`} className="sr-only">Edit draft</label>
            <textarea id={`body-${draft.id}`} rows={12} className="input font-sans" value={body} onChange={(e) => setBody(e.target.value)} />
          </>
        ) : (
          <p className="whitespace-pre-line text-[15px] leading-relaxed">{body}</p>
        )}
        {draft.sources.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Sources:</span>
            {draft.sources.map((s) => (
              <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-ocean-600 underline">
                {s.label} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
            ))}
          </div>
        )}
        {error && <div className="mt-4"><FormAlert>{error}</FormAlert></div>}
      </div>

      {!decided ? (
        <footer className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">
          <button className="btn-ghost text-coral-600" disabled={busy} onClick={() => decide("rejected")}><X className="h-4 w-4" aria-hidden /> Reject</button>
          <button className="btn-secondary" disabled={busy} onClick={() => setEditing(!editing)} aria-pressed={editing}>
            <Pencil className="h-4 w-4" aria-hidden /> {editing ? "Done editing" : "Edit"}
          </button>
          <button className="btn-primary" disabled={busy || !body.trim()} onClick={() => decide("approved")}><Check className="h-4 w-4" aria-hidden /> {sends ? "Approve and send" : "Approve"}</button>
        </footer>
      ) : (
        <footer className="border-t border-line px-6 py-3 text-xs text-muted">
          Audit: {draft.status} by {draft.decidedBy ?? "an advisor"}{draft.decidedAt ? ` at ${nzDateTime(draft.decidedAt)}` : ""}{draft.edited ? " · edited before sending" : ""}
        </footer>
      )}
    </article>
  );
}
