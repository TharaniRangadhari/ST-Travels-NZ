"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Plane, X } from "lucide-react";

const links = [
  { href: "/", label: "New Zealand" },
  { href: "/overseas", label: "Overseas" },
  { href: "/plan", label: "Plan a trip" },
  { href: "/enquiry", label: "Get a quote" },
  { href: "/trips", label: "My trips" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isAdvisor = pathname.startsWith("/advisor");
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  // Close the phone menu after navigating, and on Escape.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
      <div className="h-1 bg-gradient-to-r from-sky-500 via-teal-400 via-40% to-orange-400" aria-hidden />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-orange-400 via-rose-500 to-violet-600 text-white shadow-md shadow-rose-500/30">
            <Plane className="h-5 w-5 -rotate-45" aria-hidden />
          </span>
          <span className="leading-tight">
            TS Trip Hub
            <span className="block text-xs font-medium text-muted">by ST Travels NZ</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {!isAdvisor &&
            links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-medium ${isActive(l.href) ? "bg-sky-50 text-sky-800 ring-1 ring-sky-200" : "text-ink-soft hover:bg-canvas"}`}
              >
                {l.label}
              </Link>
            ))}
          <Link
            href={isAdvisor ? "/" : "/advisor"}
            className="ml-3 rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink hover:bg-canvas"
          >
            {isAdvisor ? "Client view" : "Advisor workbench"}
          </Link>
        </nav>

        <button className="btn-ghost md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? "Close menu" : "Open menu"}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" className="border-t border-line bg-white px-4 py-3 md:hidden" aria-label="Mobile">
          {[...links, { href: "/advisor", label: "Advisor workbench" }].map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={`block rounded-lg px-3 py-2.5 font-medium ${isActive(l.href) ? "bg-sky-50 text-sky-800" : "hover:bg-canvas"}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
