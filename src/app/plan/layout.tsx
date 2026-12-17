import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI trip planner",
  description: "Describe your trip and get a draft day-by-day plan in seconds. An ST Travels NZ advisor then turns it into a real quote.",
  alternates: { canonical: "/plan" },
};

export default function PlanLayout({ children }: { children: React.ReactNode }) {
  return children;
}
