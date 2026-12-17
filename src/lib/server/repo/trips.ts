import "server-only";
import type { z } from "zod";
import type { FareOption, Quote, Reminder, Segment, SegmentStatus, SessionUser, Traveller, Trip, TripDocument, TripMessage, TripStatus, TripSummary } from "@/lib/types";
import type { quoteSchema } from "@/lib/validation";
import { all, get, nextRef, nowIso, run, tx } from "../db";

const SUMMARY = `
  SELECT t.id, t.title, t.destination, c.name AS clientName, COALESCE(a.name, 'ST Travels NZ') AS advisorName, t.status,
         t.depart_date AS departDate, t.return_date AS returnDate, t.adults, t.children
  FROM trips t JOIN users c ON c.id = t.user_id LEFT JOIN users a ON a.id = t.advisor_id`;

export function tripsForUser(userId: string): TripSummary[] {
  return all<TripSummary>(`${SUMMARY} WHERE t.user_id = ? ORDER BY t.depart_date`, userId);
}

/** Clients may only see their own trips; advisors may see all. */
export function canViewTrip(user: SessionUser, trip: Pick<Trip, "userId">) {
  return user.role === "advisor" || trip.userId === user.id;
}

export function getTrip(id: string): Trip | undefined {
  const t = get<TripSummary & { userId: string; disruption: string | null }>(`${SUMMARY.replace("SELECT t.id,", "SELECT t.id, t.user_id AS userId, t.disruption,")} WHERE t.id = ?`, id);
  if (!t) return undefined;

  const travellers = all<Traveller>(
    "SELECT id, given_names AS givenNames, surname, passport_last4 AS passportLast4, passport_expiry AS passportExpiry, nationality FROM travellers WHERE trip_id = ? ORDER BY id",
    id,
  );
  const segments = all<{ id: string; flight: string; fc: string; fcity: string; ftz: string; tc: string; tcity: string; ttz: string; dep: string; arr: string; status: SegmentStatus }>(
    "SELECT id, flight, from_code fc, from_city fcity, from_tz ftz, to_code tc, to_city tcity, to_tz ttz, depart_utc dep, arrive_utc arr, status FROM segments WHERE trip_id = ? ORDER BY depart_utc",
    id,
  ).map<Segment>((s) => ({ id: s.id, flight: s.flight, from: { code: s.fc, city: s.fcity, tz: s.ftz }, to: { code: s.tc, city: s.tcity, tz: s.ttz }, departUtc: s.dep, arriveUtc: s.arr, status: s.status }));

  const q = get<Omit<Quote, "options" | "paid">>(
    "SELECT id, deposit_percent AS depositPercent, held_until AS heldUntil, intro, approved_by AS approvedBy, approved_at AS approvedAt FROM quotes WHERE trip_id = ?",
    id,
  );
  let quote: Quote | null = null;
  if (q) {
    const options = all<FareOption>(
      "SELECT id, label, airline, per_adult_cents AS perAdultCents, per_child_cents AS perChildCents, terms FROM quote_options WHERE quote_id = ? ORDER BY position",
      q.id,
    );
    const paid = get<{ optionId: string; amountCents: number; receipt: string }>(
      "SELECT option_id AS optionId, amount_cents AS amountCents, id AS receipt FROM payments WHERE trip_id = ? AND status = 'succeeded' ORDER BY created_at LIMIT 1",
      id,
    );
    quote = { ...q, options, paid: paid ?? null };
  }

  const reminders = all<Omit<Reminder, "done"> & { done: number }>("SELECT id, type, due, done FROM reminders WHERE trip_id = ? ORDER BY due", id).map((r) => ({ ...r, done: !!r.done }));
  const documents = all<Omit<TripDocument, "ready"> & { ready: number }>("SELECT id, name, ready FROM documents WHERE trip_id = ? ORDER BY id", id).map((d) => ({ ...d, ready: !!d.ready }));
  return { ...t, travellers, segments, quote, reminders, documents };
}

/** Totals in cents for one fare option. */
export function optionTotalCents(o: Pick<FareOption, "perAdultCents" | "perChildCents">, adults: number, children: number) {
  return o.perAdultCents * adults + o.perChildCents * children;
}

export function depositCents(totalCents: number, percent: number) {
  return Math.round((totalCents * percent) / 100);
}

/** Creates the client's trip and its approved quote from an enquiry. */
export function createTripWithQuote(input: z.output<typeof quoteSchema>, enquiry: { id: string; userId: string; destination: string; departDate: string; returnDate: string }, advisor: SessionUser): string {
  return tx(() => {
    const tripId = nextRef("TRP", 1000);
    const quoteId = nextRef("Q", 1000);
    const now = nowIso();
    run(
      "INSERT INTO trips (id, user_id, enquiry_id, advisor_id, title, destination, status, depart_date, return_date, adults, children, created_at) VALUES (?, ?, ?, ?, ?, ?, 'Quote ready', ?, ?, ?, ?, ?)",
      tripId, enquiry.userId, enquiry.id, advisor.id, input.title, enquiry.destination, enquiry.departDate, enquiry.returnDate, input.adults, input.children, now,
    );
    const heldUntil = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
    run("INSERT INTO quotes (id, trip_id, deposit_percent, held_until, intro, approved_by, approved_at) VALUES (?, ?, ?, ?, ?, ?, ?)", quoteId, tripId, input.depositPercent, heldUntil, input.intro, advisor.name, now);
    input.options.forEach((o, i) =>
      run(
        "INSERT INTO quote_options (id, quote_id, position, label, airline, per_adult_cents, per_child_cents, terms, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        `${quoteId}-${i + 1}`, quoteId, i + 1, o.label, o.airline, Math.round(o.perAdult * 100), Math.round(o.perChild * 100), o.terms, o.source,
      ),
    );
    // Copy the enquiry's travellers onto the trip; passport numbers are added later by the advisor.
    run(
      "INSERT INTO travellers (id, trip_id, given_names, surname, passport_expiry) SELECT ? || '-' || id, ?, given_names, surname, passport_expiry FROM enquiry_travellers WHERE enquiry_id = ?",
      tripId, tripId, enquiry.id,
    );
    run("INSERT INTO reminders (id, trip_id, type, due) VALUES (?, ?, 'Deposit due', ?)", `${tripId}-r1`, tripId, heldUntil);
    run("INSERT INTO documents (id, trip_id, name, ready) VALUES (?, ?, 'Quote (PDF)', 0)", `${tripId}-d1`, tripId);
    run("UPDATE enquiries SET status = 'quoted', assigned_to = COALESCE(assigned_to, ?) WHERE id = ?", advisor.id, enquiry.id);
    return tripId;
  });
}

export function findPaymentByKey(key: string) {
  return get<{ id: string; status: "succeeded" | "declined"; tripId: string; amountCents: number }>(
    "SELECT id, status, trip_id AS tripId, amount_cents AS amountCents FROM payments WHERE idempotency_key = ?",
    key,
  );
}

export function recordPayment(p: { tripId: string; optionId: string; amountCents: number; status: "succeeded" | "declined"; provider: string; providerRef: string; idempotencyKey: string }): string {
  return tx(() => {
    const id = nextRef("RCPT", 1000);
    run(
      "INSERT INTO payments (id, trip_id, option_id, amount_cents, status, provider, provider_ref, idempotency_key, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id, p.tripId, p.optionId, p.amountCents, p.status, p.provider, p.providerRef, p.idempotencyKey, nowIso(),
    );
    if (p.status === "succeeded") {
      run("UPDATE trips SET status = 'Deposit paid' WHERE id = ?", p.tripId);
      run("UPDATE reminders SET done = 1 WHERE trip_id = ? AND type = 'Deposit due'", p.tripId);
    }
    return id;
  });
}

export function setTripStatus(id: string, status: TripStatus, disruption: string | null = null) {
  run("UPDATE trips SET status = ?, disruption = ? WHERE id = ?", status, disruption, id);
}

export function tripContact(id: string) {
  return get<{ email: string; name: string; advisorEmail: string | null; advisorName: string | null }>(
    "SELECT c.email, c.name, a.email AS advisorEmail, a.name AS advisorName FROM trips t JOIN users c ON c.id = t.user_id LEFT JOIN users a ON a.id = t.advisor_id WHERE t.id = ?",
    id,
  );
}

export function addMessage(tripId: string, userId: string, body: string) {
  run("INSERT INTO messages (trip_id, user_id, body, created_at) VALUES (?, ?, ?, ?)", tripId, userId, body, nowIso());
}

export function listMessages(tripId: string): TripMessage[] {
  return all<TripMessage>(
    "SELECT m.id, m.trip_id AS tripId, COALESCE(u.name, 'Deleted user') AS fromName, COALESCE(u.role, 'client') AS fromRole, m.body, m.created_at AS createdAt FROM messages m LEFT JOIN users u ON u.id = m.user_id WHERE m.trip_id = ? ORDER BY m.id",
    tripId,
  );
}

export function activeSegments() {
  return all<{ id: string; tripId: string; flight: string; route: string; status: SegmentStatus; departUtc: string }>(
    "SELECT id, trip_id AS tripId, flight, from_code || ' → ' || to_code AS route, status, depart_utc AS departUtc FROM segments WHERE depart_utc >= ? ORDER BY depart_utc",
    new Date(Date.now() - 86_400_000).toISOString(),
  );
}

/**
 * Removes full passport numbers once a trip is over (keeps the last four for records).
 * Run daily by /api/cron/maintenance.
 */
export function purgePassportNumbers(daysAfterReturn = 30) {
  const cutoff = new Date(Date.now() - daysAfterReturn * 86_400_000).toISOString().slice(0, 10);
  return run(
    "UPDATE travellers SET passport_number_enc = NULL WHERE passport_number_enc IS NOT NULL AND trip_id IN (SELECT id FROM trips WHERE return_date < ?)",
    cutoff,
  ).changes;
}
