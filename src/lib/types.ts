// Domain types shared by the server data layer and the pages that render it.
// Money is held in whole cents to keep totals exact; dates are ISO strings.

export type Role = "client" | "advisor";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export type TripStatus = "Enquiry" | "Quote ready" | "Deposit paid" | "Ticketed" | "Disrupted";
export type SegmentStatus = "On time" | "Delayed" | "Cancelled";

export interface Traveller {
  id: string;
  givenNames: string;
  surname: string;
  /** Last four characters only. The full number never leaves the server. */
  passportLast4: string | null;
  passportExpiry: string | null;
  nationality: string | null;
}

export interface Segment {
  id: string;
  flight: string;
  from: { code: string; city: string; tz: string };
  to: { code: string; city: string; tz: string };
  departUtc: string;
  arriveUtc: string;
  status: SegmentStatus;
}

export interface FareOption {
  id: string;
  label: string;
  airline: string;
  perAdultCents: number;
  perChildCents: number;
  terms: string;
}

export interface Quote {
  id: string;
  depositPercent: number;
  heldUntil: string;
  intro: string;
  approvedBy: string;
  approvedAt: string;
  options: FareOption[];
  paid: { optionId: string; amountCents: number; receipt: string } | null;
}

export interface Reminder { id: string; type: string; due: string; done: boolean }
export interface TripDocument { id: string; name: string; ready: boolean }

export interface TripSummary {
  id: string;
  title: string;
  destination: string;
  clientName: string;
  advisorName: string;
  status: TripStatus;
  departDate: string;
  returnDate: string;
  adults: number;
  children: number;
}

export interface Trip extends TripSummary {
  userId: string;
  disruption: string | null;
  travellers: Traveller[];
  segments: Segment[];
  quote: Quote | null;
  reminders: Reminder[];
  documents: TripDocument[];
}

export type EnquiryStatus = "new" | "quoting" | "quoted" | "closed";

export interface EnquiryRow {
  id: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string | null;
  destination: string;
  departDate: string;
  returnDate: string;
  budgetCents: number | null;
  notes: string | null;
  source: string;
  status: EnquiryStatus;
  assignedTo: string | null;
  assignedName: string | null;
  travellerCount: number;
  createdAt: string;
}

export type DraftKind = "Client message" | "Itinerary" | "Quote text";
export type DraftStatus = "pending" | "approved" | "rejected";

export interface Draft {
  id: string;
  kind: DraftKind;
  tripId: string | null;
  clientName: string;
  reason: string;
  body: string;
  originalBody: string;
  sources: { label: string; url: string }[];
  status: DraftStatus;
  decidedBy: string | null;
  decidedAt: string | null;
  edited: boolean;
  createdAt: string;
}

export type Severity = "high" | "medium" | "low";

export interface Alert {
  id: string;
  tripId: string;
  clientName: string;
  flight: string;
  change: string;
  severity: Severity;
  detectedAt: string;
  draftId: string | null;
  resolved: boolean;
}

export interface AuditEntry { id: number; at: string; who: string; what: string }

export interface OutboxEmail { id: number; to: string; subject: string; body: string; createdAt: string; status: "queued" | "sent" | "failed" }

export interface TripMessage { id: number; tripId: string; fromName: string; fromRole: Role; body: string; createdAt: string }
