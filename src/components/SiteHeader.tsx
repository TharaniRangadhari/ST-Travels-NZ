"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Plane, UserRound, X } from "lucide-react";
import type { SessionUser } from "@/lib/types";

const links = [
  { href: "/", label: "New Zealand" },
  { href: "/overseas", label: "Overseas" },
  { href: "/plan", label: "Plan a trip" },
  { href: "/enquiry", label: "Get a quote" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);
  const isAdvisor = pathname.startsWith("/advisor");
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  // Close the phone menu after navigating, and on Escape.
  useEffect(() => setOpen(false), [pathname]);

  // Who is signed in. Fetched in the browser so the public pages can stay static.
  useEffect(() => {
    const ctrl = new AbortController();
    fetch("/api/auth/me", { signal: ctrl.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((d: { user: SessionUser | null }) => setUser(d.user))
      .catch(() => {});
    return () => ctrl.abort();
  }, [pathname]);

  const navLinks = [
    ...links,
    ...(user?.role === "client" ? [{ href: "/trips", label: "My trips" }] : []),
  ];
  const workbench = user?.role === "advisor";
  const accountLinks = user
    ? [...(workbench ? [{ href: isAdvisor ? "/" : "/advisor", label: isAdvisor ? "Client view" : "Advisor workbench" }] : []), { href: "/account", label: "Account" }]
    : [{ href: "/login", label: "Sign in" }];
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
            <span className="block text-xs font-medium text-muted">by ST Group of Companies</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {!isAdvisor &&
            navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm font-medium ${isActive(l.href) ? "bg-sky-50 text-sky-800 ring-1 ring-sky-200" : "text-ink-soft hover:bg-canvas"}`}
              >
                {l.label}
              </Link>
            ))}
          {workbench && (
            <Link href={isAdvisor ? "/" : "/advisor"} className="ml-3 rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink hover:bg-canvas">
              {isAdvisor ? "Client view" : "Advisor workbench"}
            </Link>
          )}
          {user === undefined ? (
            <span className="ml-2 h-9 w-24" aria-hidden />
          ) : user ? (
            <Link href="/account" aria-current={isActive("/account") ? "page" : undefined} className="ml-2 inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-ink hover:bg-canvas">
              <UserRound className="h-4 w-4" aria-hidden />
              <span className="max-w-32 truncate">{user.name.split(" ")[0]}</span>
            </Link>
          ) : (
            <Link href="/login" className="ml-2 rounded-lg bg-crimson-600 px-3 py-2 text-sm font-semibold text-white hover:bg-crimson-700">Sign in</Link>
          )}
        </nav>

        <button className="btn-ghost md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav" aria-label={open ? "Close menu" : "Open menu"}>
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <nav id="mobile-nav" className="border-t border-line bg-white px-4 py-3 md:hidden" aria-label="Mobile">
          {[...(isAdvisor ? [] : navLinks), ...accountLinks].map((l) => (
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
