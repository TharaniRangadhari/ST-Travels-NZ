// Mock data for the UI prototype. All travellers, passport numbers and bookings are fake.

export type TripStatus = "Enquiry" | "Quote ready" | "Deposit paid" | "Ticketed" | "Disrupted";

export interface Traveller {
  id: string;
  givenNames: string;
  surname: string;
  passportNumber: string; // fake
  passportExpiry: string; // ISO date
  nationality: string;
}

export interface Segment {
  id: string;
  flight: string;
  from: { code: string; city: string; tz: string };
  to: { code: string; city: string; tz: string };
  departUtc: string;
  arriveUtc: string;
  status: "On time" | "Delayed" | "Cancelled";
}

export interface FareOption {
  id: string;
  label: string;
  airline: string;
  perAdult: number;
  perChild: number;
  terms: string;
}

export interface Trip {
  id: string;
  title: string;
  destination: string;
  client: string;
  advisor: string;
  status: TripStatus;
  departDate: string;
  returnDate: string;
  adults: number;
  children: number;
  travellers: Traveller[];
  segments: Segment[];
  quote?: { options: FareOption[]; depositPercent: number; selectedId?: string; approvedBy: string; approvedAt: string };
  reminders: { id: string; type: string; due: string; done: boolean }[];
  documents: { id: string; name: string; ready: boolean }[];
}

export const trips: Trip[] = [
  {
    id: "TRP-1042",
    title: "Family winter trip to Gold Coast",
    destination: "Gold Coast, Australia",
    client: "Aroha Ngata",
    advisor: "Priya Sharma",
    status: "Quote ready",
    departDate: "2027-07-03",
    returnDate: "2027-07-13",
    adults: 2,
    children: 2,
    travellers: [
      { id: "t1", givenNames: "Aroha Mere", surname: "Ngata", passportNumber: "TEST00112", passportExpiry: "2031-02-14", nationality: "New Zealand" },
      { id: "t2", givenNames: "Wiremu", surname: "Ngata-Brown", passportNumber: "TEST00113", passportExpiry: "2027-12-01", nationality: "New Zealand" },
      { id: "t3", givenNames: "Kōwhai", surname: "Ngata-Brown", passportNumber: "TEST00114", passportExpiry: "2029-06-20", nationality: "New Zealand" },
      { id: "t4", givenNames: "Tama", surname: "Ngata-Brown", passportNumber: "TEST00115", passportExpiry: "2030-09-09", nationality: "New Zealand" },
    ],
    segments: [
      { id: "s1", flight: "NZ 0201", from: { code: "AKL", city: "Auckland", tz: "Pacific/Auckland" }, to: { code: "OOL", city: "Gold Coast", tz: "Australia/Brisbane" }, departUtc: "2027-07-02T21:00:00Z", arriveUtc: "2027-07-03T01:10:00Z", status: "On time" },
      { id: "s2", flight: "NZ 0202", from: { code: "OOL", city: "Gold Coast", tz: "Australia/Brisbane" }, to: { code: "AKL", city: "Auckland", tz: "Pacific/Auckland" }, departUtc: "2027-07-13T02:30:00Z", arriveUtc: "2027-07-13T05:45:00Z", status: "On time" },
    ],
    quote: {
      depositPercent: 20,
      approvedBy: "Priya Sharma",
      approvedAt: "2026-12-01T10:24:00+13:00",
      options: [
        { id: "f1", label: "Option A · Seat + bag", airline: "Air New Zealand", perAdult: 689.0, perChild: 589.0, terms: "Changes allowed for a fee of $75 per person plus any fare difference. Non-refundable; credit held for 12 months." },
        { id: "f2", label: "Option B · Flexible", airline: "Air New Zealand", perAdult: 849.5, perChild: 729.5, terms: "Free changes up to 24 hours before departure. Refundable less a $50 per person fee." },
        { id: "f3", label: "Option C · Budget", airline: "Jetstar", perAdult: 512.25, perChild: 512.25, terms: "No refunds. Changes $99 per person per flight plus fare difference. Bags extra." },
      ],
    },
    reminders: [
      { id: "r1", type: "Deposit due", due: "2026-12-10", done: false },
      { id: "r2", type: "Passport check: Wiremu (expires within 6 months of return)", due: "2027-01-15", done: false },
      { id: "r3", type: "Balance due", due: "2027-05-03", done: false },
      { id: "r4", type: "Online check-in opens", due: "2027-07-02", done: false },
    ],
    documents: [
      { id: "d1", name: "Quote — 3 fare options (PDF)", ready: true },
      { id: "d2", name: "E-tickets", ready: false },
      { id: "d3", name: "Hotel vouchers", ready: false },
    ],
  },
  {
    id: "TRP-1038",
    title: "Visiting whānau in Los Angeles",
    destination: "Los Angeles, USA",
    client: "Aroha Ngata",
    advisor: "Priya Sharma",
    status: "Disrupted",
    departDate: "2027-01-18",
    returnDate: "2027-02-01",
    adults: 1,
    children: 0,
    travellers: [
      { id: "t1", givenNames: "Aroha Mere", surname: "Ngata", passportNumber: "TEST00112", passportExpiry: "2031-02-14", nationality: "New Zealand" },
    ],
    segments: [
      { id: "s1", flight: "NZ 0006", from: { code: "AKL", city: "Auckland", tz: "Pacific/Auckland" }, to: { code: "LAX", city: "Los Angeles", tz: "America/Los_Angeles" }, departUtc: "2027-01-18T06:30:00Z", arriveUtc: "2027-01-18T18:25:00Z", status: "Cancelled" },
      { id: "s2", flight: "NZ 0005", from: { code: "LAX", city: "Los Angeles", tz: "America/Los_Angeles" }, to: { code: "AKL", city: "Auckland", tz: "Pacific/Auckland" }, departUtc: "2027-01-31T05:30:00Z", arriveUtc: "2027-01-31T18:40:00Z", status: "On time" },
    ],
    reminders: [
      { id: "r1", type: "ESTA application (check official US site)", due: "2027-01-04", done: true },
      { id: "r2", type: "Online check-in opens", due: "2027-01-17", done: false },
    ],
    documents: [
      { id: "d1", name: "E-ticket", ready: true },
      { id: "d2", name: "Itinerary (PDF)", ready: true },
    ],
  },
];

export const enquiries = [
  { id: "ENQ-311", client: "Sanjay Patel", trip: "Family to Mumbai for a wedding", travellers: 5, dates: "12/03/2027 – 02/04/2027", received: "2 hours ago", source: "AI planner hand-off" },
  { id: "ENQ-310", client: "Mei Lin Chen", trip: "Parents visiting from Shanghai", travellers: 2, dates: "05/05/2027 – 30/06/2027", received: "5 hours ago", source: "Enquiry form" },
  { id: "ENQ-309", client: "Hēmi Walker", trip: "Rarotonga honeymoon", travellers: 2, dates: "20/02/2027 – 27/02/2027", received: "Yesterday", source: "Phone" },
];

export interface Draft {
  id: string;
  kind: "Client message" | "Itinerary" | "Quote text";
  tripId: string;
  client: string;
  reason: string;
  body: string;
  sources: { label: string; url: string }[];
}

export const drafts: Draft[] = [
  {
    id: "DR-88",
    kind: "Client message",
    tripId: "TRP-1038",
    client: "Aroha Ngata",
    reason: "Flight NZ 0006 cancelled (mock status feed)",
    body:
      "Kia ora Aroha,\n\nYour flight NZ 0006 from Auckland to Los Angeles on Mon 18 Jan has been cancelled by the airline. Don't worry — we're on it.\n\nWe've held two options for you:\n1. NZ 0002 the same evening, departing 9:40 pm, arriving 1:30 pm local time.\n2. NZ 0006 the next day at the original time.\n\nReply with 1 or 2, or call us on the number below, and we'll confirm it for you.\n\nNgā mihi,\nPriya — ST Travels NZ",
    sources: [{ label: "Airline schedule change notice", url: "#" }],
  },
  {
    id: "DR-87",
    kind: "Quote text",
    tripId: "TRP-1042",
    client: "Aroha Ngata",
    reason: "New quote for family of 4",
    body:
      "Here are three fare options for your family trip to the Gold Coast, 3–13 July 2027. Option B gives you free changes up to 24 hours before departure, which may suit school-holiday plans. Prices are in NZD and held until 10/12/2026.",
    sources: [{ label: "Supplier fare rules", url: "#" }],
  },
];

export const alerts = [
  { id: "AL-21", tripId: "TRP-1038", client: "Aroha Ngata", flight: "NZ 0006 AKL → LAX", change: "Cancelled", detected: "4 min ago", severity: "high" as const, draftId: "DR-88" },
  { id: "AL-20", tripId: "TRP-1029", client: "Sanjay Patel", flight: "SQ 0286 AKL → SIN", change: "Delayed 2h 15m", detected: "38 min ago", severity: "medium" as const },
  { id: "AL-19", tripId: "TRP-1017", client: "Mei Lin Chen", flight: "CZ 0306 CAN → AKL", change: "Gate change", detected: "1 hour ago", severity: "low" as const },
];

export const auditLog = [
  { at: "01/12/2026 10:24", who: "Priya Sharma", what: "Approved quote TRP-1042 (3 options)" },
  { at: "01/12/2026 10:11", who: "AI assistant", what: "Drafted quote text DR-87" },
  { at: "30/11/2026 16:02", who: "Priya Sharma", what: "Edited and sent message to Mei Lin Chen" },
];

export function getTrip(id: string) {
  return trips.find((t) => t.id === id);
}
