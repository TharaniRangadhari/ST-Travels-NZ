"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { UserCheck } from "lucide-react";
import { api } from "@/lib/api-client";
import type { EnquiryStatus } from "@/lib/types";

export function EnquiryControls({ id, status, assigned }: { id: string; status: EnquiryStatus; assigned: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function update(body: { status?: EnquiryStatus; assignToMe?: boolean }) {
    setBusy(true);
    setError("");
    const res = await api(`/api/enquiries/${id}`, { method: "PATCH", body });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    router.refresh();
  }

  return (
    <>
      {!assigned && (
        <button className="btn-secondary" disabled={busy} onClick={() => update({ assignToMe: true, status: status === "new" ? "quoting" : undefined })}>
          <UserCheck className="h-4 w-4" aria-hidden /> Take it
        </button>
      )}
      <label className="sr-only" htmlFor={`status-${id}`}>Status of {id}</label>
      <select id={`status-${id}`} className="input w-auto py-2" value={status} disabled={busy} onChange={(e) => update({ status: e.target.value as EnquiryStatus })}>
        <option value="new">New</option>
        <option value="quoting">Quoting</option>
        <option value="quoted">Quoted</option>
        <option value="closed">Closed</option>
      </select>
      {error && <p role="alert" className="w-full text-sm text-coral-600">{error}</p>}
    </>
  );
}
