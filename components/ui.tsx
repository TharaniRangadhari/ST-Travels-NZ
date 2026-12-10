import { Sparkles, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

type Tone = "neutral" | "brand" | "sun" | "coral" | "ocean";

const tones: Record<Tone, string> = {
  neutral: "bg-canvas text-ink-soft ring-line",
  brand: "bg-brand-50 text-brand-700 ring-brand-100",
  sun: "bg-sun-50 text-sun-700 ring-sun-500/30",
  coral: "bg-coral-50 text-coral-600 ring-coral-600/20",
  ocean: "bg-blue-50 text-ocean-600 ring-ocean-600/20",
};

export function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** Every AI-generated item carries this label until an advisor approves it. */
export function AiDraftBadge({ label = "AI draft · not yet checked by an advisor" }: { label?: string }) {
  return (
    <Badge tone="sun">
      <Sparkles className="h-3 w-3" aria-hidden /> {label}
    </Badge>
  );
}

export function ApprovedBadge({ by }: { by: string }) {
  return (
    <Badge tone="brand">
      <ShieldCheck className="h-3 w-3" aria-hidden /> Checked by {by}
    </Badge>
  );
}

export function statusTone(status: string): Tone {
  if (status === "Disrupted" || status === "Cancelled") return "coral";
  if (status === "Quote ready" || status === "Delayed") return "sun";
  if (status === "Deposit paid" || status === "Ticketed" || status === "On time") return "brand";
  return "neutral";
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-sm font-bold uppercase tracking-wide text-orange-700">{eyebrow}</p>}
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
      </div>
      {children}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-base font-semibold">{children}</h2>
      {action}
    </div>
  );
}

/** Colourful banner used at the top of inner client pages. */
export function PageHero({ eyebrow, title, subtitle, children, tone = "ocean" }: { eyebrow?: string; title: string; subtitle?: string; children?: ReactNode; tone?: "ocean" | "sunset" | "lagoon" }) {
  const bg = {
    ocean: "from-crimson-700 via-crimson-600 to-rosegold-600",
    sunset: "from-orange-600 via-rose-600 to-violet-700",
    lagoon: "from-teal-800 via-teal-700 to-emerald-700",
  }[tone];
  return (
    <section className={`relative overflow-clip bg-gradient-to-br ${bg} text-white`}>
      <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-gradient-to-br from-amber-300 via-orange-400 to-rose-500 opacity-80" aria-hidden />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 h-64 w-64 rounded-full bg-cyan-300/20 blur-3xl" aria-hidden />
      <div className="relative mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-4 px-4 pb-12 pt-8 sm:px-6">
        <div>
          {eyebrow && <p className="mb-1 text-sm font-bold uppercase tracking-wide text-amber-300">{eyebrow}</p>}
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 max-w-2xl text-white/90">{subtitle}</p>}
        </div>
        {children}
      </div>
      <svg className="absolute bottom-0 left-0 h-8 w-full text-canvas" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden>
        <path fill="currentColor" d="M0 40c240 20 480 15 720-5s480-20 720 5v20H0z" />
      </svg>
    </section>
  );
}
