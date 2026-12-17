"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BookOpenCheck, CalendarDays, ExternalLink, MapPin, Send, Sparkles, UserRound, Users, Wallet } from "lucide-react";
import { AiDraftBadge, Badge } from "@/components/ui";
import { api } from "@/lib/api-client";
import type { PlanReply, PlanStarter } from "@/lib/plan-types";
import { quoteHref } from "@/lib/quote-link";

type Msg =
  | { role: "user"; text: string }
  | {
      role: "ai";
      text: string;
      days?: { day: string; plan: string }[];
      sources?: { label: string; url: string }[];
      estimate?: string;
      mode?: PlanReply["mode"];
      suggestions?: PlanStarter[];
      error?: boolean;
    };

// What a good first message covers, shown beside the chat.
const tips = [
  { icon: Users, text: "Who's going (adults, kids and their ages)" },
  { icon: CalendarDays, text: "Roughly when, and for how long" },
  { icon: MapPin, text: "Where, or the kind of trip you want" },
  { icon: Wallet, text: "Your budget in NZD" },
];

/** The planner chat. Starter questions come from the question bank (app/plan/page.tsx loads them). */
export function PlanChat({ starters }: { starters: PlanStarter[] }) {
  const [messages, setMessages] = useState<Msg[]>([
    { role: "ai", text: "Kia ora! Tell me who's travelling, roughly when, where you'd like to go and your budget. I'll draft a plan, then an ST advisor can turn it into a real quote." },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [sampleMode, setSampleMode] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  // "Plan with AI" from a search result arrives with the place filled in, ready to finish and send.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setInput(q.slice(0, 200) + " ");
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, thinking]);

  async function send(text: string, questionId?: string) {
    if (!text.trim() || thinking) return;
    const next: Msg[] = [...messages, { role: "user", text }];
    setMessages(next);
    setInput("");
    setThinking(true);
    // Send the conversation so far (without the welcome message) so follow-ups keep context.
    const history = next.slice(1).filter((m) => !(m.role === "ai" && m.error)).slice(-12).map((m) => ({
      role: m.role === "user" ? ("user" as const) : ("assistant" as const),
      content: m.role === "user" ? m.text : [m.text, ...(m.days ?? []).map((d) => `${d.day}: ${d.plan}`)].join("\n"),
    }));
    const res = await api<PlanReply>("/api/plan", { body: { messages: history, questionId } });
    setThinking(false);
    if (!res.ok) {
      setMessages((m) => [...m, { role: "ai", text: res.status === 429 ? "You're sending messages quickly. Please wait a minute and try again." : "Sorry, I couldn't draft a plan just now. Please try again, or ask an ST advisor.", error: true }]);
      return;
    }
    setSampleMode(res.data.mode === "sample");
    const { text: replyText, days, estimate, sources, mode, suggestions } = res.data;
    setMessages((m) => [
      ...m,
      { role: "ai", text: replyText, days: days.length ? days : undefined, estimate: estimate || undefined, sources: sources.length ? sources : undefined, mode, suggestions: suggestions?.length ? suggestions : undefined },
    ]);
  }

  const hasPlan = messages.some((m) => m.role === "ai" && m.days);
  const firstAsk = messages.find((m) => m.role === "user")?.text;
  // The quote form carries what was asked, so the advisor sees the plan request in the enquiry.
  const handoffHref = quoteHref({ notes: firstAsk ? `From the trip planner: ${firstAsk}` : undefined, source: "plan" });

  return (
    <div className="mx-auto grid max-w-7xl items-start gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_320px]">
      <section className={`card flex flex-col overflow-hidden ${messages.length > 1 ? "h-[calc(100dvh-8.5rem)] min-h-[480px]" : ""}`} aria-label="Trip planner chat">
        <div className="flex items-center justify-between bg-gradient-to-r from-violet-600 via-fuchsia-600 to-rose-500 px-5 py-3.5 text-white">
          <div>
            <h1 className="font-semibold">Trip planner</h1>
            <p className="text-xs text-white/90">Ideas only. Prices and rules are confirmed by your advisor.{sampleMode ? " AI drafting is off right now." : ""}</p>
          </div>
          <Sparkles className="h-5 w-5 text-amber-200" aria-hidden />
        </div>

        <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-4" aria-live="polite">
          {messages.map((m, i) =>
            m.role === "user" ? (
              <p key={i} className="ml-auto w-fit max-w-[80%] rounded-2xl rounded-br-sm bg-gradient-to-r from-sky-600 to-teal-600 px-4 py-2.5 text-[15px] text-white">
                {m.text}
              </p>
            ) : (
              <div key={i} className="max-w-[90%] space-y-3 rounded-2xl rounded-bl-sm bg-canvas px-4 py-3 text-[15px]">
                {i > 0 && !m.error && m.mode === "bank" && (
                  <Badge tone="ocean">
                    <BookOpenCheck className="h-3 w-3" aria-hidden /> From our advisors&apos; answers · prices not confirmed
                  </Badge>
                )}
                {i > 0 && !m.error && m.mode === "ai" && <AiDraftBadge label="AI draft · prices not confirmed" />}
                <p>{m.text}</p>
                {m.days && (
                  <ol className="space-y-2">
                    {m.days.map((d) => (
                      <li key={d.day} className="rounded-lg bg-white p-3">
                        <span className="text-xs font-semibold uppercase text-brand-600">{d.day}</span>
                        <p className="text-sm">{d.plan}</p>
                      </li>
                    ))}
                  </ol>
                )}
                {m.estimate && <p className="text-sm italic text-ink-soft">{m.estimate}</p>}
                {m.sources && (
                  <ul className="space-y-1">
                    {m.sources.map((s) => (
                      <li key={s.url}>
                        <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-ocean-600 underline">
                          {s.label} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
                {m.suggestions && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {m.suggestions.map((s) => (
                      <button key={s.id} onClick={() => void send(s.question, s.id)} disabled={thinking} className="rounded-xl border border-line bg-white px-3 py-2 text-left text-sm text-ink-soft transition hover:border-violet-400 hover:bg-violet-50 hover:text-violet-800">
                        <span className="block text-xs font-semibold text-violet-700">{s.label}</span>
                        {s.question}
                      </button>
                    ))}
                  </div>
                )}
                {i > 0 && !m.error && (
                  <Link href={handoffHref} className="btn-secondary w-full sm:w-auto">
                    <UserRound className="h-4 w-4" aria-hidden /> Ask an ST advisor
                  </Link>
                )}
              </div>
            ),
          )}
          {thinking && <p role="status" className="w-fit rounded-2xl bg-canvas px-4 py-3 text-sm text-muted">Drafting…</p>}
        </div>

        {messages.length === 1 && starters.length > 0 && (
          <div className="px-5 pb-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Try one of these</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {starters.map((s) => (
                <button key={s.id} onClick={() => void send(s.question, s.id)} className="rounded-xl border border-line bg-white px-3.5 py-2.5 text-left text-sm text-ink-soft transition hover:border-violet-400 hover:bg-violet-50 hover:text-violet-800">
                  <span className="block text-xs font-semibold text-violet-700">{s.label}</span>
                  {s.question}
                </button>
              ))}
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
          className="flex gap-2 border-t border-line p-4"
        >
          <label htmlFor="msg" className="sr-only">Message</label>
          <input id="msg" className="input" maxLength={4000} placeholder="e.g. 2 adults to Rotorua in February, about $1,500…" value={input} onChange={(e) => setInput(e.target.value)} />
          <button className="btn-primary" disabled={!input.trim() || thinking} aria-label="Send">
            <Send className="h-4 w-4" aria-hidden />
          </button>
        </form>
      </section>

      <aside className="space-y-4 lg:sticky lg:top-24">
        <div className="card p-5">
          <h2 className="font-semibold">Ready for real prices?</h2>
          <p className="mt-1.5 text-sm text-ink-soft">An advisor turns your draft into a quote in NZD with the supplier&apos;s change and cancellation terms. Add who&apos;s travelling and we&apos;ll reply within one working day.</p>
          {hasPlan ? (
            <Link href={handoffHref} className="btn-primary mt-4 w-full">Hand over to an advisor</Link>
          ) : (
            <>
              <button disabled className="btn-primary mt-4 w-full">Hand over to an advisor</button>
              <p className="mt-2 text-xs text-muted">Draft a plan first.</p>
            </>
          )}
        </div>
        <div className="card p-5">
          <h2 className="mb-2.5 font-semibold">For a better first draft, include</h2>
          <ul className="space-y-2 text-sm text-ink-soft">
            {tips.map((t) => (
              <li key={t.text} className="flex items-start gap-2.5">
                <t.icon className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" aria-hidden />
                {t.text}
              </li>
            ))}
          </ul>
        </div>
        <div className="card p-5 text-sm text-ink-soft">
          <h2 className="mb-2 font-semibold text-ink">What the planner won&apos;t do</h2>
          <ul className="list-disc space-y-1 pl-4">
            <li>Confirm prices or availability</li>
            <li>State visa, entry or health rules without an official link</li>
            <li>Ask for your passport or card number</li>
            <li>Book anything. A person does that with you.</li>
          </ul>
        </div>
      </aside>
    </div>
  );
}
