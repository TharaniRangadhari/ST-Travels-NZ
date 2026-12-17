// Test data for the automation suite. Accounts are the made-up demo users seeded into the
// test database (lib/server/db/seed.ts); nothing here is real.

export const DEMO_PASSWORD = "TripHub-demo-2026";

export const users = {
  client: { email: "aroha@example.test", name: "Aroha Ngata" },
  advisor: { email: "priya@example.test", name: "Priya Sharma" },
} as const;

export type Role = keyof typeof users;

/** A date `days` from today as yyyy-mm-dd (what date inputs take). */
export const isoInDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** A value no other test run will have used, e.g. for new accounts and questions. */
export const unique = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

/** A complete enquiry a traveller might send. */
export function enquiryData(over: Partial<EnquiryData> = {}): EnquiryData {
  return {
    destination: "Rarotonga",
    depart: isoInDays(75),
    ret: isoInDays(82),
    notes: "Automation test enquiry",
    name: "Auto Mation",
    email: `${unique("auto")}@example.test`,
    traveller: { givenNames: "Auto", surname: "Mation" },
    ...over,
  };
}

export interface EnquiryData {
  destination: string;
  depart: string;
  ret: string;
  notes: string;
  name: string;
  email: string;
  traveller: { givenNames: string; surname: string };
}
