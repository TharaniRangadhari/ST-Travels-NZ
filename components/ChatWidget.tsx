"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ExternalLink, LayoutList, MessageCircle, Plane, Send, ShieldCheck, Sparkles, UserRound, X } from "lucide-react";

interface ChatLink { label: string; href: string; external?: boolean }
interface Related { id: string; question: string }
interface ChatMsg {
  role: "user" | "bot";
  text: string;
  links?: ChatLink[];
  related?: Related[];
  source?: "faq" | "flight" | "place" | "fallback" | "error";
  draft?: boolean;
}
interface FaqGroup { id: string; name: string; faqs: Related[] }

const starters = ["Flights to Rarotonga", "Ideas for Japan", "Do I need a visa?", "Can I cancel and get a refund?"];

// The question list is fetched once per page load and kept here.
let faqCache: FaqGroup[] | null = null;

export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"chat" | "browse">("chat");
  const [groups, setGroups] = useState<FaqGroup[] | null>(faqCache);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [msgs, setMsgs] = useState<ChatMsg[]>([
    { role: "bot", text: "Kia ora! I'm the ST Travels NZ assistant. Ask me about places to visit, flights, bookings, payments or travel documents, or browse common questions." },
  ]);
  const [scrolled, setScrolled] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [msgs, typing, view]);

  useEffect(() => {
    if (open && view === "chat") inputRef.current?.focus();
  }, [open, view]);

  // The "Ask about your trip" label covers page content, so hide it once the visitor starts scrolling.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 240);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Escape closes the assistant.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Load the sorted question list the first time the assistant opens.
  useEffect(() => {
    if (!open || faqCache) return;
    fetch("/api/faqs")
      .then((r) => r.json())
      .then((d: { categories: FaqGroup[] }) => {
        faqCache = d.categories;
        setGroups(d.categories);
      })
      .catch(() => {});
  }, [open]);

  // The advisor workbench and the full planner page don't need the floating assistant.
  if (pathname.startsWith("/advisor") || pathname === "/plan") return null;

  async function send(text: string) {
    if (!text.trim() || typing) return;
    setView("chat");
    setMsgs((m) => [...m, { role: "user", text }]);
    setInput("");
    setTyping(true);
    try {
      const res = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: text }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setMsgs((m) => [...m, { role: "bot", ...data.answer, related: data.related }]);
    } catch {
      setMsgs((m) => [
        ...m,
        { role: "bot", source: "error", text: "Sorry, I couldn't reach our server just now. Please try again, or contact an advisor.", links: [{ label: "Contact an advisor", href: "/enquiry" }] },
      ]);
    } finally {
      setTyping(false);
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <section
          role="dialog"
          aria-label="Trip assistant"
          className="flex h-[min(580px,calc(100vh-7rem))] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-3xl bg-white shadow-2xl shadow-sky-950/30 ring-1 ring-line"
        >
          <header className="bg-gradient-to-r from-sky-700 via-teal-700 to-emerald-700 px-4 pt-3 text-white">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white/20 ring-2 ring-white/40">
                <Plane className="h-5 w-5 -rotate-45" aria-hidden />
              </span>
              <div className="flex-1">
                <p className="font-semibold">Trip assistant</p>
                <p className="flex items-center gap-1.5 text-xs text-white/90">
                  <span className="h-2 w-2 rounded-full bg-emerald-300" aria-hidden /> Advisors reply within 1 working day
                </p>
              </div>
              <button onClick={() => setOpen(false)} className="rounded-full p-1.5 hover:bg-white/20" aria-label="Close chat">
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div role="tablist" aria-label="Assistant view" className="mt-3 flex gap-1 text-sm font-semibold">
              {(["chat", "browse"] as const).map((v) => (
                <button
                  key={v}
                  role="tab"
                  aria-selected={view === v}
                  onClick={() => setView(v)}
                  className={`inline-flex items-center gap-1.5 rounded-t-xl px-3 py-2 ${view === v ? "bg-white text-teal-800" : "text-white/90 hover:bg-white/10"}`}
                >
                  {v === "chat" ? <MessageCircle className="h-4 w-4" aria-hidden /> : <LayoutList className="h-4 w-4" aria-hidden />}
                  {v === "chat" ? "Chat" : "Browse questions"}
                </button>
              ))}
            </div>
          </header>

          {view === "browse" ? (
            <div className="flex-1 overflow-y-auto px-3 py-3">
              {!groups && <p className="p-4 text-center text-sm text-muted">Loading questions…</p>}
              {groups?.map((g) => (
                <div key={g.id} className="mb-2 overflow-hidden rounded-2xl ring-1 ring-line">
                  <button
                    onClick={() => setExpanded(expanded === g.id ? null : g.id)}
                    aria-expanded={expanded === g.id}
                    className="flex w-full items-center justify-between gap-2 bg-sky-50/70 px-3 py-2.5 text-left text-sm font-semibold hover:bg-sky-50"
                  >
                    <span>{g.name}</span>
                    <span className="flex items-center gap-1.5 text-xs text-muted">
                      {g.faqs.length}
                      <ChevronDown className={`h-4 w-4 transition ${expanded === g.id ? "rotate-180" : ""}`} aria-hidden />
                    </span>
                  </button>
                  {expanded === g.id && (
                    <ul className="divide-y divide-line">
                      {g.faqs.map((f) => (
                        <li key={f.id}>
                          <button onClick={() => send(f.question)} className="w-full px-3 py-2.5 text-left text-sm text-ink-soft hover:bg-teal-50 hover:text-teal-900">
                            {f.question}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-sky-50/60 to-white px-4 py-4" aria-live="polite">
              {msgs.map((m, i) =>
                m.role === "user" ? (
                  <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-gradient-to-r from-orange-500 to-rose-600 px-3.5 py-2 text-sm text-white">
                    {m.text}
                  </p>
                ) : (
                  <div key={i} className="max-w-[92%] space-y-2 rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 text-sm shadow-sm ring-1 ring-line">
                    {m.source === "faq" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                        <ShieldCheck className="h-3 w-3" aria-hidden /> From our help answers
                      </span>
                    )}
                    {m.draft && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        <Sparkles className="h-3 w-3" aria-hidden /> Suggestion
                      </span>
                    )}
                    <p>{m.text}</p>
                    {m.links && m.links.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {m.links.map((l) =>
                          l.external ? (
                            <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 ring-1 ring-sky-200 hover:bg-sky-100">
                              {l.label} <ExternalLink className="h-3 w-3" aria-hidden />
                            </a>
                          ) : (
                            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-800 ring-1 ring-sky-200 hover:bg-sky-100">
                              {l.label}
                            </Link>
                          ),
                        )}
                      </div>
                    )}
                    {m.related && m.related.length > 0 && (
                      <div className="border-t border-line pt-2">
                        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">{m.source === "fallback" ? "Did you mean" : "Related questions"}</p>
                        <ul className="space-y-1">
                          {m.related.map((r) => (
                            <li key={r.id}>
                              <button onClick={() => send(r.question)} className="text-left text-xs font-medium text-teal-800 underline-offset-2 hover:underline">
                                {r.question}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ),
              )}
              {typing && (
                <div className="flex w-fit gap-1 rounded-2xl bg-white px-3.5 py-3 shadow-sm ring-1 ring-line" aria-label="Assistant is typing">
                  {[0, 150, 300].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-teal-500" style={{ animationDelay: `${d}ms` }} />)}
                </div>
              )}
              {msgs.length === 1 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {starters.map((s) => (
                    <button key={s} onClick={() => send(s)} className="rounded-full border border-teal-200 bg-white px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-50">
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex gap-2 border-t border-line p-3">
            <label htmlFor="chat-input" className="sr-only">Ask about trips</label>
            <input ref={inputRef} id="chat-input" maxLength={500} className="input py-2 text-sm" placeholder="Ask about a trip, place or flight…" value={input} onChange={(e) => setInput(e.target.value)} />
            <button className="btn-primary px-3" disabled={!input.trim() || typing} aria-label="Send">
              <Send className="h-4 w-4" aria-hidden />
            </button>
          </form>
          <p className="flex items-center justify-center gap-1 pb-2 text-[11px] text-muted">
            <UserRound className="h-3 w-3" aria-hidden /> An ST advisor confirms prices and rules.
          </p>
        </section>
      )}

      <button
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={open ? "Close trip assistant" : "Open trip assistant"}
        className="group relative grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-orange-500 via-rose-500 to-violet-600 text-white shadow-xl shadow-rose-500/40 transition hover:scale-105"
      >
        {!open && <span className="absolute inset-0 animate-ping rounded-full bg-rose-400 opacity-30 [animation-iteration-count:3] motion-reduce:hidden" aria-hidden />}
        {open ? <X className="relative h-7 w-7" aria-hidden /> : <MessageCircle className="relative h-7 w-7" aria-hidden />}
        {!open && (
          <span className={`absolute right-full mr-3 hidden whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-ink shadow-lg ring-1 ring-line transition-opacity sm:block ${scrolled ? "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" : "opacity-100"}`}>
            Ask about your trip ✈️
          </span>
        )}
      </button>
    </div>
  );
}
