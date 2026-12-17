import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { getEnquiry, listEnquiries } from "@/lib/server/repo/enquiries";
import { QuoteBuilder } from "./QuoteBuilder";

export const metadata: Metadata = { title: "Quote builder" };

export default async function QuoteBuilderPage({ searchParams }: { searchParams: Promise<{ enquiry?: string }> }) {
  const id = (await searchParams).enquiry;
  if (!id) {
    const open = listEnquiries({ status: "open" });
    return (
      <>
        <PageHeader eyebrow="Advisor workbench" title="Quote builder" />
        <p className="-mt-5 mb-5 text-sm text-ink-soft">Choose the enquiry this quote is for.</p>
        {open.length === 0 && <p className="card p-6 text-ink-soft">No open enquiries.</p>}
        <ul className="space-y-2">
          {open.map((e) => (
            <li key={e.id}>
              <Link href={`/advisor/quotes/new?enquiry=${e.id}`} className="card flex flex-wrap items-center gap-3 p-4 hover:border-brand-500">
                <span className="font-semibold">{e.destination}</span>
                <span className="text-sm text-ink-soft">{e.contactName} · {formatDate(e.departDate)} – {formatDate(e.returnDate)}</span>
                <span className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-brand-700">{e.id} <ArrowRight className="h-4 w-4" aria-hidden /></span>
              </Link>
            </li>
          ))}
        </ul>
      </>
    );
  }
  const enquiry = getEnquiry(id);
  if (!enquiry) notFound();
  return (
    <QuoteBuilder
      enquiry={{
        id: enquiry.id,
        clientName: enquiry.contactName,
        destination: enquiry.destination,
        dates: `${formatDate(enquiry.departDate)} – ${formatDate(enquiry.returnDate)}`,
        travellers: enquiry.travellerCount,
        notes: enquiry.notes,
        hasAccount: !!enquiry.userId,
        status: enquiry.status,
      }}
    />
  );
}
