"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { api } from "@/lib/api-client";
import { FormAlert } from "@/components/forms";
import type { TripMessage } from "@/lib/types";

const time = (iso: string) => new Intl.DateTimeFormat("en-NZ", { dateStyle: "short", timeStyle: "short", timeZone: "Pacific/Auckland" }).format(new Date(iso));

export function MessagesPanel({ tripId, advisorFirst, initial }: { tripId: string; advisorFirst: string; initial: TripMessage[] }) {
  const [messages, setMessages] = useState(initial);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    setError("");
    const res = await api<{ messages: TripMessage[] }>(`/api/trips/${tripId}/messages`, { body: { body } });
    setSending(false);
    if (!res.ok) return setError(res.fields.body ?? res.error);
    setMessages(res.data.messages);
    setBody("");
  }

  return (
    <section className="card border-0 bg-gradient-to-br from-violet-700 via-fuchsia-700 to-rose-600 p-6 text-white" aria-labelledby="messages-heading">
      <h2 id="messages-heading" className="font-semibold">Message {advisorFirst}</h2>
      <p className="mt-1 text-sm text-white/90">Replies within one working day, faster during disruptions.</p>
      {messages.length > 0 && (
        <ol className="mt-4 max-h-64 space-y-2 overflow-y-auto" aria-label="Conversation">
          {messages.map((m) => (
            <li key={m.id} className={`rounded-xl px-3 py-2 text-sm ${m.fromRole === "advisor" ? "bg-white/15" : "ml-6 bg-white text-ink"}`}>
              <p className="whitespace-pre-line">{m.body}</p>
              <p className={`mt-1 text-xs ${m.fromRole === "advisor" ? "text-white/80" : "text-muted"}`}>{m.fromName} · {time(m.createdAt)}</p>
            </li>
          ))}
        </ol>
      )}
      <form onSubmit={send} className="mt-4 space-y-2">
        {error && <FormAlert>{error}</FormAlert>}
        <label htmlFor="msg" className="sr-only">Your message</label>
        <textarea id="msg" rows={3} maxLength={2000} className="input text-ink" placeholder="Ask a question about this trip…" value={body} onChange={(e) => setBody(e.target.value)} />
        <button className="btn w-full bg-white text-violet-800 hover:bg-violet-50" disabled={sending || !body.trim()}>
          <Send className="h-4 w-4" aria-hidden /> {sending ? "Sending…" : "Send message"}
        </button>
      </form>
    </section>
  );
}
