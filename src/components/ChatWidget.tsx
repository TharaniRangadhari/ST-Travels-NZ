"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MessageCircle, X } from "lucide-react";

// The chat panel is fetched the first time it's needed (or when the visitor points at or
// focuses the button), keeping it out of every page's initial JavaScript.
const loadPanel = () => import("./ChatPanel");
const ChatPanel = dynamic(loadPanel, {
  ssr: false,
  loading: () => (
    <p role="status" className="w-[calc(100vw-2rem)] max-w-sm rounded-3xl bg-white p-6 text-center text-sm text-muted shadow-2xl ring-1 ring-line">
      Opening the assistant…
    </p>
  ),
});

export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Becomes true on first open and stays true, so the conversation survives closing.
  const [started, setStarted] = useState(false);
  const [scrolled, setScrolled] = useState(false);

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

  // The advisor workbench and the full planner page don't need the floating assistant.
  if (pathname.startsWith("/advisor") || pathname === "/plan") return null;

  const toggle = () => {
    setStarted(true);
    setOpen((o) => !o);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {started && <ChatPanel visible={open} onClose={() => setOpen(false)} />}

      <button
        onClick={toggle}
        onPointerEnter={loadPanel}
        onFocus={loadPanel}
        aria-expanded={open}
        // The name starts with the visible label so voice-control users can say what they see.
        aria-label={open ? "Close trip assistant" : "Ask about your trip"}
        className="group relative grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-orange-500 via-rose-500 to-violet-600 text-white shadow-xl shadow-rose-500/40 transition hover:scale-105"
      >
        {!open && <span className="absolute inset-0 animate-ping rounded-full bg-rose-400 opacity-30 [animation-iteration-count:3] motion-reduce:hidden" aria-hidden />}
        {open ? <X className="relative h-7 w-7" aria-hidden /> : <MessageCircle className="relative h-7 w-7" aria-hidden />}
        {!open && (
          <span className={`absolute right-full mr-3 hidden whitespace-nowrap rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-ink shadow-lg ring-1 ring-line transition-opacity sm:block ${scrolled ? "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" : "opacity-100"}`}>
            Ask about your trip <span aria-hidden>✈️</span>
          </span>
        )}
      </button>
    </div>
  );
}
