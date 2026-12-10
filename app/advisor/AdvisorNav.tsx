"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BellRing, FileSignature, Inbox, LayoutDashboard, Calculator, MessagesSquare } from "lucide-react";
import { alerts, drafts } from "@/lib/data";

const items = [
  { href: "/advisor", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/advisor/approvals", label: "Approvals", icon: FileSignature, count: drafts.length },
  { href: "/advisor/alerts", label: "Disruption watch", icon: BellRing, count: alerts.length, urgent: true },
  { href: "/advisor/quotes/new", label: "Quote builder", icon: Calculator },
  { href: "/advisor#enquiries", label: "Enquiries", icon: Inbox },
  { href: "/advisor/faqs", label: "Assistant answers", icon: MessagesSquare },
];

export function AdvisorNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Advisor" className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map((it) => {
        const active = it.exact ? pathname === it.href : pathname.startsWith(it.href) && !it.href.includes("#");
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${active ? "bg-white text-sky-800 shadow-sm ring-1 ring-sky-200" : "text-ink-soft hover:bg-white/70"}`}
          >
            <it.icon className="h-4 w-4" aria-hidden />
            <span className="flex-1">{it.label}</span>
            {it.count ? (
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${it.urgent ? "bg-coral-600 text-white" : "bg-brand-100 text-brand-700"}`}>{it.count}</span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
