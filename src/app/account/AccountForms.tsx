"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Download, LogOut, Save, Trash2 } from "lucide-react";
import { api } from "@/lib/api-client";
import { errorProps, FieldError, FormAlert } from "@/components/forms";
import type { SessionUser } from "@/lib/types";

export function AccountForms({ user }: { user: SessionUser }) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [nameMsg, setNameMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [busy, setBusy] = useState(false);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await api("/api/account", { method: "PATCH", body: { name } });
    setBusy(false);
    setNameMsg(res.ok ? { ok: true, text: "Saved." } : { ok: false, text: res.fields.name ?? res.error });
    if (res.ok) router.refresh();
  }

  async function signOut() {
    await api("/api/auth/logout", { method: "POST", body: {} });
    router.replace("/");
    router.refresh();
  }

  async function deleteAccount() {
    setBusy(true);
    const res = await api("/api/account", { method: "DELETE", body: {} });
    setBusy(false);
    if (!res.ok) return setDeleteError(res.error);
    router.replace("/?deleted=1");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <form onSubmit={saveName} className="card space-y-4 p-6">
        <h2 className="font-semibold">Your details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="name">Name</label>
            <input id="name" className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} {...errorProps("name", nameMsg && !nameMsg.ok ? nameMsg.text : undefined)} />
            <FieldError id="name" message={nameMsg && !nameMsg.ok ? nameMsg.text : undefined} />
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" className="input bg-canvas" value={user.email} readOnly aria-describedby="email-hint" />
            <p id="email-hint" className="mt-1 text-xs text-muted">To change your email, ask your advisor.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary" disabled={busy || name.trim() === user.name}><Save className="h-4 w-4" aria-hidden /> Save</button>
          {nameMsg?.ok && <span role="status" className="text-sm text-brand-700">{nameMsg.text}</span>}
        </div>
      </form>

      <section className="card space-y-3 p-6">
        <h2 className="font-semibold">Reminders</h2>
        <p className="text-sm text-ink-soft">We email you 3 days before each deposit, passport check and check-in reminder, at {user.email}. Text-message reminders are coming soon.</p>
      </section>

      {user.role === "client" && (
        <section className="card space-y-4 p-6">
          <h2 className="font-semibold">Your data</h2>
          <p className="text-sm text-ink-soft">
            Under the Privacy Act 2020 you can see and correct the information we hold about you. Read our <Link href="/legal#privacy" className="underline">privacy policy</Link>.
          </p>
          <a href="/api/account/export" className="btn-secondary w-fit"><Download className="h-4 w-4" aria-hidden /> Download my data</a>

          <div className="border-t border-line pt-4">
            {!confirmDelete ? (
              <button type="button" className="btn-ghost text-coral-600" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" aria-hidden /> Delete my account</button>
            ) : (
              <div className="space-y-3 rounded-xl border border-coral-600/30 bg-coral-50 p-4">
                <p className="text-sm font-semibold text-coral-600">Delete your account permanently?</p>
                <p className="text-sm text-ink-soft">Your trips, quotes and messages will be deleted and you will be signed out. This can&apos;t be undone. Paid bookings are kept for our records, and an advisor will contact you about them.</p>
                {deleteError && <FormAlert>{deleteError}</FormAlert>}
                <div className="flex gap-2">
                  <button type="button" className="btn bg-coral-600 text-white hover:bg-crimson-700" disabled={busy} onClick={deleteAccount}>Yes, delete my account</button>
                  <button type="button" className="btn-secondary" onClick={() => { setConfirmDelete(false); setDeleteError(""); }}>Cancel</button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <button type="button" className="btn-secondary" onClick={signOut}><LogOut className="h-4 w-4" aria-hidden /> Sign out</button>
    </div>
  );
}
