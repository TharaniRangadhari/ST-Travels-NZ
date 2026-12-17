import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Mail, Phone } from "lucide-react";
import { Badge, PageHeader } from "@/components/ui";
import { formatDate, formatNZD } from "@/lib/format";
import { timeAgo } from "@/lib/time";
import type { EnquiryStatus } from "@/lib/types";
import { getEnquiry, listEnquiries } from "@/lib/server/repo/enquiries";
import { EnquiryControls } from "./EnquiryControls";

export const metadata: Metadata = { title: "Enquiries" };

const TABS: { key: EnquiryStatus | "open" | "all"; label: string }[] = [
  { key: "open", label: "Open" },
  { key: "new", label: "New" },
  { key: "quoting", label: "Quoting" },
  { key: "quoted", label: "Quoted" },
  { key: "closed", label: "Closed" },
  { key: "all", label: "All" },
];

const tone = { new: "sun", quoting: "ocean", quoted: "brand", closed: "neutral" } as const;

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const requested = (await searchParams).status;
  const tab = TABS.find((t) => t.key === requested)?.key ?? "open";
  const rows = listEnquiries(tab === "all" ? {} : { status: tab });

  return (
    <>
      <PageHeader eyebrow="Advisor workbench" title="Enquiries" />
      <nav aria-label="Filter enquiries" className="-mt-4 mb-5 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t.key} href={`/advisor/enquiries?status=${t.key}`} aria-current={t.key === tab ? "page" : undefined}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 ${t.key === tab ? "bg-crimson-600 text-white ring-crimson-600" : "bg-white text-ink-soft ring-line hover:text-ink"}`}>
            {t.label}
          </Link>
        ))}
      </nav>

      {rows.length === 0 && <p className="card p-6 text-ink-soft">No enquiries here.</p>}
      <ul className="space-y-3">
        {rows.map((e) => {
          const detail = getEnquiry(e.id)!;
          return (
            <li key={e.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{e.destination}</h2>
                    <Badge tone={tone[e.status]}>{e.status}</Badge>
                    <Badge tone={e.source.startsWith("AI") ? "sun" : "neutral"}>{e.source}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-ink-soft">
                    {e.contactName} · {formatDate(e.departDate)} – {formatDate(e.returnDate)} · {e.travellerCount} traveller{e.travellerCount === 1 ? "" : "s"}
                    {e.budgetCents ? ` · budget ${formatNZD(e.budgetCents / 100)}` : ""}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted"><Clock className="h-3 w-3" aria-hidden />{e.id} · received {timeAgo(e.createdAt)}{e.assignedName ? ` · assigned to ${e.assignedName}` : " · unassigned"}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <EnquiryControls id={e.id} status={e.status} assigned={!!e.assignedTo} />
                  {(e.status === "new" || e.status === "quoting") && (
                    <Link href={`/advisor/quotes/new?enquiry=${e.id}`} className="btn-primary">Build quote <ArrowRight className="h-4 w-4" aria-hidden /></Link>
                  )}
                </div>
              </div>
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer font-medium text-brand-700">Details</summary>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1">
                    <p className="inline-flex items-center gap-1.5"><Mail className="h-4 w-4 text-muted" aria-hidden /><a className="underline" href={`mailto:${e.contactEmail}`}>{e.contactEmail}</a></p>
                    {e.contactPhone && <p className="inline-flex items-center gap-1.5"><Phone className="h-4 w-4 text-muted" aria-hidden />{e.contactPhone}</p>}
                    {e.notes && <p className="whitespace-pre-line text-ink-soft">{e.notes}</p>}
                    {!detail.userId && <p className="text-sun-700">No account yet: the client needs to sign up with this email before a quote can be sent.</p>}
                  </div>
                  <div>
                    <p className="mb-1 font-medium">Travellers (names as on passport)</p>
                    <ul className="space-y-0.5 text-ink-soft">
                      {detail.travellers.map((t, i) => (
                        <li key={i}>{t.givenNames} <span className="uppercase">{t.surname}</span>{t.passportExpiry ? ` · passport expires ${formatDate(t.passportExpiry)}` : ""}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </>
  );
}
