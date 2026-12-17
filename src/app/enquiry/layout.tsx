import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Get a quote",
  description: "Tell us about your trip and an ST Travels NZ advisor will send real prices in NZD within one working day. Nothing is booked or charged until you say yes.",
  alternates: { canonical: "/enquiry" },
};

export default function EnquiryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
