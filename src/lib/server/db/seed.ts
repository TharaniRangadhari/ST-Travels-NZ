import type { DatabaseSync } from "node:sqlite";
import catalog from "@data/catalog.json";
import faqData from "@data/faqs.json";
import planData from "@data/plan-questions.json";
import { hashPasswordSync } from "../auth/password";
import { encrypt } from "../crypto";
import { transaction } from "./transaction";

// Loads the reference content (FAQs, places, airports, the planner's question bank), and in
// development the demo trips, drafts and test accounts.
// Every person, passport number and booking below is made up.
//
// Demo sign-ins (development and tests only, never seeded in production):
//   client   aroha@example.test
//   advisor  priya@example.test
//   password TripHub-demo-2026   (same for every demo account)
export const DEMO_PASSWORD = "TripHub-demo-2026";

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

/** First start: reference content, plus the demo data when asked for. */
export function seed(conn: DatabaseSync, { demo }: { demo: boolean }) {
  transaction(conn, () => {
    seedReference(conn);
    if (demo) seedDemo(conn);
  });
}

const isEmpty = (conn: DatabaseSync, table: string) => !conn.prepare(`SELECT 1 FROM ${table} LIMIT 1`).get();

/**
 * Fills each reference table that is still empty, so a database created before a table existed
 * gets its content on the next start. Tables an advisor has already edited are left alone.
 */
export function seedReference(conn: DatabaseSync) {
  transaction(conn, () => {
    const now = new Date().toISOString();
    if (isEmpty(conn, "faq_categories")) {
      const insCat = conn.prepare("INSERT INTO faq_categories (id, name, icon, position) VALUES (?, ?, ?, ?)");
      faqData.categories.forEach((c, i) => insCat.run(c.id, c.name, c.icon, i));
    }
    if (isEmpty(conn, "faqs")) {
      const insFaq = conn.prepare("INSERT INTO faqs (id, category, question, answer, keywords, links, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)");
      for (const f of faqData.faqs) insFaq.run(f.id, f.category, f.question, f.answer, JSON.stringify(f.keywords), JSON.stringify(f.links), now);
    }
    if (isEmpty(conn, "airports")) {
      const ins = conn.prepare("INSERT INTO airports (code, city, country, hours_from_akl, region, lat, lon) VALUES (?, ?, ?, ?, ?, ?, ?)");
      for (const a of catalog.airports) ins.run(a.code, a.city, a.country, a.hoursFromAKL, a.region, a.lat, a.lon);
    }
    if (isEmpty(conn, "destinations")) {
      const ins = conn.prepare("INSERT INTO destinations (name, country, kind, region, airport, blurb, photo, best_time, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
      catalog.destinations.forEach((p, i) => ins.run(p.name, p.country, p.kind, p.region, p.airport, p.blurb, p.photo, p.bestTime, i));
    }
    if (isEmpty(conn, "nz_places")) {
      const ins = conn.prepare(
        "INSERT INTO nz_places (name, region, island, blurb, image, image_alt, credit_author, credit_license, credit_file, airport, tags, kind, lat, lon, position) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      );
      catalog.nzPlaces.forEach((p: (typeof catalog.nzPlaces)[number] & { imageAlt?: string }, i) =>
        ins.run(p.name, p.region, p.island, p.blurb, p.image, p.imageAlt ?? null, p.credit.author, p.credit.license, p.credit.file, p.airport, JSON.stringify(p.tags), p.kind, p.lat, p.lon, i),
      );
    }
    if (isEmpty(conn, "featured_destinations")) {
      const ins = conn.prepare("INSERT INTO featured_destinations (key, name, blurb, place, photo, search, position) VALUES (?, ?, ?, ?, ?, ?, ?)");
      catalog.featuredDestinations.forEach((d, i) => ins.run(d.key, d.name, d.blurb, d.place, d.photo, d.search, i));
    }
    if (isEmpty(conn, "featured_routes")) {
      const ins = conn.prepare("INSERT INTO featured_routes (from_code, to_code, position) VALUES (?, ?, ?)");
      catalog.featuredRoutes.forEach((r, i) => ins.run(r.from, r.to, i));
    }
    if (isEmpty(conn, "plan_questions")) {
      const ins = conn.prepare(
        "INSERT INTO plan_questions (id, label, question, keywords, reply_text, days, estimate, sources, featured, position, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      );
      planData.questions.forEach((q, i) =>
        ins.run(q.id, q.label, q.question, JSON.stringify(q.keywords), q.text, JSON.stringify(q.days), q.estimate, JSON.stringify(q.sources), q.featured ? 1 : 0, i, now),
      );
    }
  });
}

function seedDemo(conn: DatabaseSync) {
  const hash = hashPasswordSync(DEMO_PASSWORD);
  const users = [
    ["u-priya", "priya@example.test", "Priya Sharma", "advisor"],
    ["u-aroha", "aroha@example.test", "Aroha Ngata", "client"],
    ["u-sanjay", "sanjay@example.test", "Sanjay Patel", "client"],
    ["u-mei", "mei@example.test", "Mei Lin Chen", "client"],
  ] as const;
  const insUser = conn.prepare("INSERT INTO users (id, email, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)");
  for (const [id, email, name, role] of users) insUser.run(id, email, name, role, hash, hoursAgo(24 * 60));

  const insTrip = conn.prepare(
    "INSERT INTO trips (id, user_id, advisor_id, title, destination, status, disruption, depart_date, return_date, adults, children, created_at) VALUES (?, ?, 'u-priya', ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  insTrip.run("TRP-1042", "u-aroha", "Family winter trip to Gold Coast", "Gold Coast, Australia", "Quote ready", null, "2027-07-03", "2027-07-13", 2, 2, hoursAgo(24 * 10));
  insTrip.run("TRP-1038", "u-aroha", "Visiting whānau in Los Angeles", "Los Angeles, USA", "Disrupted", "Your flight NZ 0006 has been cancelled by the airline", "2027-01-18", "2027-02-01", 1, 0, hoursAgo(24 * 40));
  insTrip.run("TRP-1029", "u-sanjay", "Business trip to Singapore", "Singapore", "Ticketed", null, "2027-01-12", "2027-01-19", 1, 0, hoursAgo(24 * 30));
  insTrip.run("TRP-1017", "u-mei", "Parents returning from Guangzhou", "Guangzhou, China", "Ticketed", null, "2026-12-20", "2027-01-30", 2, 0, hoursAgo(24 * 50));

  const insTrav = conn.prepare("INSERT INTO travellers (id, trip_id, given_names, surname, passport_number_enc, passport_last4, passport_expiry, nationality) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  const trav = (id: string, trip: string, given: string, surname: string, passport: string, expiry: string) =>
    insTrav.run(id, trip, given, surname, encrypt(passport), passport.slice(-4), expiry, "New Zealand");
  trav("t1042-1", "TRP-1042", "Aroha Mere", "Ngata", "TEST00112", "2031-02-14");
  trav("t1042-2", "TRP-1042", "Wiremu", "Ngata-Brown", "TEST00113", "2027-12-01");
  trav("t1042-3", "TRP-1042", "Kōwhai", "Ngata-Brown", "TEST00114", "2029-06-20");
  trav("t1042-4", "TRP-1042", "Tama", "Ngata-Brown", "TEST00115", "2030-09-09");
  trav("t1038-1", "TRP-1038", "Aroha Mere", "Ngata", "TEST00112", "2031-02-14");
  trav("t1029-1", "TRP-1029", "Sanjay", "Patel", "TEST00201", "2030-03-03");
  trav("t1017-1", "TRP-1017", "Wei", "Chen", "TEST00301", "2028-08-08");
  trav("t1017-2", "TRP-1017", "Hua", "Chen", "TEST00302", "2028-08-08");

  const insSeg = conn.prepare(
    "INSERT INTO segments (id, trip_id, flight, from_code, from_city, from_tz, to_code, to_city, to_tz, depart_utc, arrive_utc, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const AKL = ["AKL", "Auckland", "Pacific/Auckland"] as const;
  const OOL = ["OOL", "Gold Coast", "Australia/Brisbane"] as const;
  const LAX = ["LAX", "Los Angeles", "America/Los_Angeles"] as const;
  const SIN = ["SIN", "Singapore", "Asia/Singapore"] as const;
  const CAN = ["CAN", "Guangzhou", "Asia/Shanghai"] as const;
  insSeg.run("s1042-1", "TRP-1042", "NZ 0201", ...AKL, ...OOL, "2027-07-02T21:00:00Z", "2027-07-03T01:10:00Z", "On time");
  insSeg.run("s1042-2", "TRP-1042", "NZ 0202", ...OOL, ...AKL, "2027-07-13T02:30:00Z", "2027-07-13T05:45:00Z", "On time");
  insSeg.run("s1038-1", "TRP-1038", "NZ 0006", ...AKL, ...LAX, "2027-01-18T06:30:00Z", "2027-01-18T18:25:00Z", "Cancelled");
  insSeg.run("s1038-2", "TRP-1038", "NZ 0005", ...LAX, ...AKL, "2027-01-31T05:30:00Z", "2027-01-31T18:40:00Z", "On time");
  insSeg.run("s1029-1", "TRP-1029", "SQ 0286", ...AKL, ...SIN, "2027-01-12T00:15:00Z", "2027-01-12T10:50:00Z", "Delayed");
  insSeg.run("s1017-1", "TRP-1017", "CZ 0306", ...CAN, ...AKL, "2027-01-29T13:00:00Z", "2027-01-30T00:30:00Z", "On time");

  conn.prepare("INSERT INTO quotes (id, trip_id, deposit_percent, held_until, intro, approved_by, approved_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .run("Q-1042", "TRP-1042", 20, "2027-01-31", "Here are three fare options for your family trip to the Gold Coast, 3–13 July 2027.", "Priya Sharma", "2026-11-30T21:24:00Z");
  const insOpt = conn.prepare("INSERT INTO quote_options (id, quote_id, position, label, airline, per_adult_cents, per_child_cents, terms, source) VALUES (?, 'Q-1042', ?, ?, ?, ?, ?, ?, ?)");
  insOpt.run("f1", 1, "Option A · Seat + bag", "Air New Zealand", 68900, 58900, "Changes allowed for a fee of $75 per person plus any fare difference. Non-refundable; credit held for 12 months.", "Airline fare rules (demo)");
  insOpt.run("f2", 2, "Option B · Flexible", "Air New Zealand", 84950, 72950, "Free changes up to 24 hours before departure. Refundable less a $50 per person fee.", "Airline fare rules (demo)");
  insOpt.run("f3", 3, "Option C · Budget", "Jetstar", 51225, 51225, "No refunds. Changes $99 per person per flight plus fare difference. Bags extra.", "Airline fare rules (demo)");

  const insRem = conn.prepare("INSERT INTO reminders (id, trip_id, type, due, done) VALUES (?, ?, ?, ?, ?)");
  insRem.run("r1042-1", "TRP-1042", "Deposit due", "2027-01-31", 0);
  insRem.run("r1042-2", "TRP-1042", "Passport check: Wiremu (expires within 6 months of return)", "2027-01-15", 0);
  insRem.run("r1042-3", "TRP-1042", "Balance due", "2027-05-03", 0);
  insRem.run("r1042-4", "TRP-1042", "Online check-in opens", "2027-07-02", 0);
  insRem.run("r1038-1", "TRP-1038", "ESTA application (check official US site)", "2027-01-04", 1);
  insRem.run("r1038-2", "TRP-1038", "Online check-in opens", "2027-01-17", 0);

  const insDoc = conn.prepare("INSERT INTO documents (id, trip_id, name, ready) VALUES (?, ?, ?, ?)");
  insDoc.run("d1042-1", "TRP-1042", "Quote — 3 fare options (PDF)", 1);
  insDoc.run("d1042-2", "TRP-1042", "E-tickets", 0);
  insDoc.run("d1042-3", "TRP-1042", "Hotel vouchers", 0);
  insDoc.run("d1038-1", "TRP-1038", "E-ticket", 1);
  insDoc.run("d1038-2", "TRP-1038", "Itinerary (PDF)", 1);

  const insEnq = conn.prepare(
    "INSERT INTO enquiries (id, user_id, contact_name, contact_email, contact_phone, destination, depart_date, return_date, budget_cents, notes, source, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', ?)",
  );
  const insEnqT = conn.prepare("INSERT INTO enquiry_travellers (enquiry_id, given_names, surname) VALUES (?, ?, ?)");
  insEnq.run("ENQ-311", "u-sanjay", "Sanjay Patel", "sanjay@example.test", null, "Mumbai, India", "2027-03-12", "2027-04-02", 1_500_000, "Family wedding. Three adults and two children.", "AI planner hand-off", hoursAgo(2));
  ["Sanjay", "Asha", "Ravi", "Anika", "Dev"].forEach((g) => insEnqT.run("ENQ-311", g, "Patel"));
  insEnq.run("ENQ-310", "u-mei", "Mei Lin Chen", "mei@example.test", null, "Shanghai, China", "2027-05-05", "2027-06-30", null, "Parents visiting from Shanghai.", "Enquiry form", hoursAgo(5));
  ["Wei", "Hua"].forEach((g) => insEnqT.run("ENQ-310", g, "Chen"));
  insEnq.run("ENQ-309", null, "Hēmi Walker", "hemi@example.test", "021 000 0000", "Rarotonga, Cook Islands", "2027-02-20", "2027-02-27", 600_000, "Honeymoon.", "Phone", hoursAgo(26));
  ["Hēmi", "Ana"].forEach((g) => insEnqT.run("ENQ-309", g, "Walker"));

  const insDraft = conn.prepare("INSERT INTO drafts (id, kind, trip_id, client_name, reason, body, original_body, sources, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
  const dr88 =
    "Kia ora Aroha,\n\nYour flight NZ 0006 from Auckland to Los Angeles on Mon 18 Jan has been cancelled by the airline. Don't worry — we're on it.\n\nWe've held two options for you:\n1. NZ 0002 the same evening, departing 9:40 pm, arriving 1:30 pm local time.\n2. NZ 0006 the next day at the original time.\n\nReply with 1 or 2, or call us on the number below, and we'll confirm it for you.\n\nNgā mihi,\nPriya — ST Travels NZ";
  const dr87 =
    "Here are three fare options for your family trip to the Gold Coast, 3–13 July 2027. Option B gives you free changes up to 24 hours before departure, which may suit school-holiday plans. Prices are in NZD and held until 31/01/2027.";
  insDraft.run("DR-88", "Client message", "TRP-1038", "Aroha Ngata", "Flight NZ 0006 cancelled (mock status feed)", dr88, dr88, JSON.stringify([{ label: "Airline schedule change notice (demo)", url: "https://www.airnewzealand.co.nz/flight-status" }]), hoursAgo(0.1));
  insDraft.run("DR-87", "Quote text", "TRP-1042", "Aroha Ngata", "New quote for family of 4", dr87, dr87, JSON.stringify([{ label: "Supplier fare rules (demo)", url: "https://www.airnewzealand.co.nz/fare-rules" }]), hoursAgo(3));

  const insAlert = conn.prepare("INSERT INTO alerts (id, trip_id, flight, change, severity, detected_at, draft_id) VALUES (?, ?, ?, ?, ?, ?, ?)");
  insAlert.run("AL-21", "TRP-1038", "NZ 0006 AKL → LAX", "Cancelled", "high", hoursAgo(0.07), "DR-88");
  insAlert.run("AL-20", "TRP-1029", "SQ 0286 AKL → SIN", "Delayed 2h 15m", "medium", hoursAgo(0.6), null);
  insAlert.run("AL-19", "TRP-1017", "CZ 0306 CAN → AKL", "Gate change", "low", hoursAgo(1), null);

  const insAudit = conn.prepare("INSERT INTO audit_log (at, actor_id, actor_label, action, entity, entity_id) VALUES (?, ?, ?, ?, ?, ?)");
  insAudit.run(hoursAgo(72), "u-priya", "Priya Sharma", "Edited and sent message to Mei Lin Chen", "trip", "TRP-1017");
  insAudit.run(hoursAgo(50), null, "AI assistant", "Drafted quote text DR-87", "draft", "DR-87");
  insAudit.run(hoursAgo(49), "u-priya", "Priya Sharma", "Approved quote TRP-1042 (3 options)", "trip", "TRP-1042");

  const setCounter = conn.prepare("INSERT INTO counters (prefix, value) VALUES (?, ?)");
  setCounter.run("ENQ", 311);
  setCounter.run("TRP", 1042);
  setCounter.run("DR", 88);
  setCounter.run("AL", 21);
  setCounter.run("Q", 1042);
}
