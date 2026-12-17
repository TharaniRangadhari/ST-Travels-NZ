import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { nzDateTime } from "@/lib/time";
import { listOutbox } from "@/lib/server/integrations/email";
import { env } from "@/lib/server/env";

export const metadata: Metadata = { title: "Email outbox" };

export default function OutboxPage() {
  const emails = listOutbox();
  return (
    <>
      <PageHeader eyebrow="Advisor workbench" title="Email outbox" />
      <p className="-mt-5 mb-6 max-w-2xl text-sm text-ink-soft">
        {env.EMAIL_PROVIDER === "outbox"
          ? "Email sending isn't connected yet, so every message the site would send is kept here instead. Nothing on this page has reached a client."
          : "Recent emails sent by the site."}
      </p>
      {emails.length === 0 && <p className="card p-6 text-ink-soft">No emails yet.</p>}
      <ul className="space-y-3">
        {emails.map((m) => (
          <li key={m.id} className="card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-2 font-semibold"><Mail className="h-4 w-4 text-muted" aria-hidden />{m.subject}</p>
              <span className="text-xs text-muted">{nzDateTime(m.createdAt)}</span>
            </div>
            <p className="mt-0.5 text-sm text-ink-soft">To: {m.to}</p>
            <details className="mt-2 text-sm">
              <summary className="cursor-pointer font-medium text-brand-700">Show message</summary>
              <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-canvas p-3 font-sans">{m.body}</pre>
            </details>
          </li>
        ))}
      </ul>
    </>
  );
}
