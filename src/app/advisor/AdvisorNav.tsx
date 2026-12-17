"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BellRing, Calculator, FileSignature, Inbox, LayoutDashboard, ListChecks, Mail, MessagesSquare } from "lucide-react";

interface Counts { drafts: number; alerts: number; enquiries: number }

export function AdvisorNav({ counts }: { counts: Counts }) {
  const pathname = usePathname();
  const items = [
    { href: "/advisor", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/advisor/enquiries", label: "Enquiries", icon: Inbox, count: counts.enquiries },
    { href: "/advisor/approvals", label: "Approvals", icon: FileSignature, count: counts.drafts },
    { href: "/advisor/alerts", label: "Disruption watch", icon: BellRing, count: counts.alerts, urgent: true },
    { href: "/advisor/quotes/new", label: "Quote builder", icon: Calculator },
    { href: "/advisor/faqs", label: "Assistant answers", icon: MessagesSquare },
    { href: "/advisor/plan-questions", label: "Planner questions", icon: ListChecks },
    { href: "/advisor/outbox", label: "Email outbox", icon: Mail },
  ];
  return (
    <nav aria-label="Advisor" className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map((it) => {
        const active = it.exact ? pathname === it.href : pathname.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            aria-current={active ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${active ? "bg-white text-sky-800 shadow-sm ring-1 ring-sky-200" : "text-ink-soft hover:bg-white/70"}`}
          >
            <it.icon className="h-4 w-4" aria-hidden />
            <span className="flex-1">{it.label}</span>
            {it.count ? (
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${it.urgent ? "bg-coral-600 text-white" : "bg-brand-100 text-brand-700"}`}>
                {it.count}
                <span className="sr-only"> waiting</span>
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
