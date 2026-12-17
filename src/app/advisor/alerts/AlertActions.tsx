"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, RefreshCw, Sparkles } from "lucide-react";
import { api } from "@/lib/api-client";

export function AlertActions({ id, hasDraft }: { id: string; hasDraft: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"draft" | "resolve" | null>(null);
  const [error, setError] = useState("");

  async function act(kind: "draft" | "resolve") {
    setBusy(kind);
    setError("");
    const res = await api(`/api/alerts/${id}/${kind}`, { method: "POST", body: {} });
    setBusy(null);
    if (!res.ok) return setError(res.error);
    router.refresh();
  }

  return (
    <>
      {hasDraft ? (
        <Link href="/advisor/approvals" className="btn-primary">Review draft</Link>
      ) : (
        <button className="btn-primary" disabled={!!busy} onClick={() => act("draft")}>
          <Sparkles className="h-4 w-4" aria-hidden /> {busy === "draft" ? "Drafting…" : "Draft message"}
        </button>
      )}
      <button className="btn-ghost" disabled={!!busy} onClick={() => act("resolve")}>
        <Check className="h-4 w-4" aria-hidden /> {busy === "resolve" ? "Saving…" : "Mark handled"}
      </button>
      {error && <p role="alert" className="w-full text-sm text-coral-600">{error}</p>}
    </>
  );
}

export function CheckNowButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  async function check() {
    setBusy(true);
    const res = await api<{ raised: number }>("/api/alerts/check", { method: "POST", body: {} });
    setBusy(false);
    setMsg(res.ok ? (res.data.raised ? `${res.data.raised} new alert${res.data.raised === 1 ? "" : "s"}` : "No new changes") : res.error);
    router.refresh();
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button className="btn-secondary" disabled={busy} onClick={check}><RefreshCw className={`h-4 w-4 ${busy ? "motion-safe:animate-spin" : ""}`} aria-hidden /> Check now</button>
      <span role="status" className="text-sm text-ink-soft">{msg}</span>
    </span>
  );
}
