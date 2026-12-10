"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, ExternalLink, MapPin, Send, Sparkles, UserRound, Users, Wallet } from "lucide-react";
import { AiDraftBadge } from "@/components/ui";
import { quoteHref } from "@/lib/quote-link";

type Msg =
  | { role: "user"; text: string }
  | { role: "ai"; text: string; days?: { day: string; plan: string }[]; sources?: { label: string; url: string }[]; estimate?: string };

const suggestions = [
  { label: "In New Zealand", text: "Long weekend in Queenstown for 2 adults in August, about $2,500" },
  { label: "Family holiday", text: "10-day family trip to the Gold Coast in July, 2 adults 2 kids, $6,000" },
  { label: "Visiting family", text: "Visiting family in Mumbai for 3 weeks in March" },
  { label: "Rules question", text: "What are the visa rules for the USA?" },
];

// What a good first message covers, shown beside the chat.
const tips = [
  { icon: Users, text: "Who's going (adults, kids and their ages)" },
  { icon: CalendarDays, text: "Roughly when, and for how long" },
  { icon: MapPin, text: "Where, or the kind of trip you want" },
  { icon: Wallet, text: "Your budget in NZD" },
];

// Mock replies until the Claude API is connected (Build step, weeks 5–6).
function mockReply(q: string): Msg {
  const s = q.toLowerCase();
  if (s.includes("visa") || s.includes("entry") || s.includes("esta")) {
    return {
      role: "ai",
      text:
        "I can't confirm visa or entry rules myself, because they change and depend on your passport. Please check the official government page below, and your ST advisor will confirm what applies to your trip before you book.",
      sources: [
        { label: "SafeTravel (NZ Government)", url: "https://www.safetravel.govt.nz" },
        { label: "US Department of State: visas", url: "https://travel.state.gov" },
      ],
    };
  }
  if (s.includes("queenstown") || s.includes("wanaka") || s.includes("wānaka")) {
    return {
      role: "ai",
      text: "Here's a relaxed long weekend in Queenstown. August is ski season, so flights and rooms fill up early.",
      days: [
        { day: "Day 1", plan: "Fly to Queenstown (about 1h 50m from Auckland). Gondola up Bob's Peak for sunset views." },
        { day: "Day 2", plan: "A day on the slopes at Coronet Peak or The Remarkables, or a scenic drive to Glenorchy." },
        { day: "Day 3", plan: "Arrowtown in the morning, then a wine tasting in the Gibbston Valley." },
        { day: "Day 4", plan: "Lake Wakatipu walk and brunch, then fly home." },
      ],
      estimate: "Your $2,500 budget may cover flights and 3 nights for two, but an advisor needs to check real prices.",
    };
  }
  if (s.includes("mumbai") || s.includes("india")) {
    return {
      role: "ai",
      text: "Here's a starting shape for a 3-week family visit. Your advisor will look for fares with good baggage allowances, which matter for gifts and long stays.",
      days: [
        { day: "Day 1–2", plan: "Fly Auckland → Mumbai, usually via Singapore or Kuala Lumpur. Allow a rest day on arrival." },
        { day: "Day 3–18", plan: "Time with family. Optional 2-night trip to Lonavala or Goa if you want a break." },
        { day: "Day 19–21", plan: "Fly home. Consider a stopover on the way back to break up the journey." },
      ],
      estimate: "Rough fare range only: your advisor will confirm real prices.",
    };
  }
  return {
    role: "ai",
    text: "Here's a relaxed 10-day plan for a family on the Gold Coast in July (school holidays, so book early).",
    days: [
      { day: "Day 1", plan: "Fly Auckland → Gold Coast (about 3h 40m). Settle in at Broadbeach or Surfers Paradise." },
      { day: "Day 2–4", plan: "Theme parks. A multi-park pass usually works out cheaper than single tickets." },
      { day: "Day 5", plan: "Rest day at Burleigh Heads: beach, park and the Saturday markets." },
      { day: "Day 6", plan: "Day trip to the hinterland: Springbrook rainforest and waterfalls." },
      { day: "Day 7–9", plan: "Wildlife sanctuary, a whale-watching cruise (July is the season) and free time." },
      { day: "Day 10", plan: "Fly home." },
    ],
    estimate: "Your $6,000 budget looks workable for flights plus 9 nights in an apartment, but an advisor needs to check real prices.",
  };
}

export default function PlannerPage() {
  const [messages, setMessages] = useState<Msg[]>([
    { role: "ai", text: "Kia ora! Tell me who's travelling, roughly when, where you'd like to go and your budget. I'll draft a plan, then an ST advisor can turn it into a real quote." },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [handedOff, setHandedOff] = useState(false);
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

  function send(text: string) {
    if (!text.trim() || thinking) return;
    setMessages((m) => [...m, { role: "user", text }]);
    setInput("");
    setThinking(true);
    setTimeout(() => {
      setMessages((m) => [...m, mockReply(text)]);
      setThinking(false);
    }, 900);
  }

  const hasPlan = messages.some((m) => m.role === "ai" && m.days);
  const firstAsk = messages.find((m) => m.role === "user")?.text;

  return (
    <div className="mx-auto grid max-w-7xl items-start gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_320px]">
      <section className={`card flex flex-col overflow-hidden ${messages.length > 1 ? "h-[calc(100dvh-8.5rem)] min-h-[480px]" : ""}`} aria-label="Trip planner chat">
        <div className="flex items-center justify-between bg-gradient-to-r from-violet-600 via-fuchsia-600 to-rose-500 px-5 py-3.5 text-white">
          <div>
            <h1 className="font-semibold">Trip planner</h1>
            <p className="text-xs text-white/90">Ideas only. Prices and rules are confirmed by your advisor.</p>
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
                {i > 0 && <AiDraftBadge label="AI draft · prices not confirmed" />}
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
                {i > 0 && (
                  <button onClick={() => setHandedOff(true)} className="btn-secondary w-full sm:w-auto">
                    <UserRound className="h-4 w-4" aria-hidden /> Ask an ST advisor
                  </button>
                )}
              </div>
            ),
          )}
          {thinking && <p className="w-fit rounded-2xl bg-canvas px-4 py-3 text-sm text-muted">Drafting…</p>}
        </div>

        {messages.length === 1 && (
          <div className="px-5 pb-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Try one of these</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {suggestions.map((s) => (
                <button key={s.text} onClick={() => send(s.text)} className="rounded-xl border border-line bg-white px-3.5 py-2.5 text-left text-sm text-ink-soft transition hover:border-violet-400 hover:bg-violet-50 hover:text-violet-800">
                  <span className="block text-xs font-semibold text-violet-700">{s.label}</span>
                  {s.text}
                </button>
              ))}
            </div>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex gap-2 border-t border-line p-4"
        >
          <label htmlFor="msg" className="sr-only">Message</label>
          <input id="msg" className="input" placeholder="e.g. 2 adults to Rotorua in February, about $1,500…" value={input} onChange={(e) => setInput(e.target.value)} />
          <button className="btn-primary" disabled={!input.trim() || thinking} aria-label="Send">
            <Send className="h-4 w-4" aria-hidden />
          </button>
        </form>
      </section>

      <aside className="space-y-4 lg:sticky lg:top-24">
        {handedOff ? (
          <div className="card border-teal-200 bg-gradient-to-br from-teal-50 to-sky-50 p-5">
            <h2 className="font-semibold text-brand-900">Sent to an ST advisor</h2>
            <p className="mt-1.5 text-sm text-brand-900/80">
              Priya will review your plan and reply within one working day with real prices. You can add traveller details now to speed things up.
            </p>
            <Link href={quoteHref({ notes: firstAsk ? `From the trip planner: ${firstAsk}` : undefined })} className="btn-primary mt-4 w-full">Add traveller details</Link>
          </div>
        ) : (
          <div className="card p-5">
            <h2 className="font-semibold">Ready for real prices?</h2>
            <p className="mt-1.5 text-sm text-ink-soft">An advisor turns your draft into a quote in NZD with the supplier&apos;s change and cancellation terms.</p>
            <button onClick={() => setHandedOff(true)} disabled={!hasPlan} className="btn-primary mt-4 w-full">
              Hand over to an advisor
            </button>
            {!hasPlan && <p className="mt-2 text-xs text-muted">Draft a plan first.</p>}
          </div>
        )}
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
