import "server-only";
import type { z } from "zod";
import type { EnquiryRow, EnquiryStatus } from "@/lib/types";
import type { enquirySchema } from "@/lib/validation";
import { all, get, nextRef, nowIso, run, tx } from "../db";

type EnquiryData = z.output<typeof enquirySchema>;

const SELECT = `
  SELECT e.id, e.contact_name AS contactName, e.contact_email AS contactEmail, e.contact_phone AS contactPhone,
         e.destination, e.depart_date AS departDate, e.return_date AS returnDate, e.budget_cents AS budgetCents,
         e.notes, e.source, e.status, e.assigned_to AS assignedTo, a.name AS assignedName, e.created_at AS createdAt,
         (SELECT COUNT(*) FROM enquiry_travellers t WHERE t.enquiry_id = e.id) AS travellerCount
  FROM enquiries e LEFT JOIN users a ON a.id = e.assigned_to`;

export function createEnquiry(data: EnquiryData, userId: string | null): string {
  return tx(() => {
    const id = nextRef("ENQ", 300);
    run(
      "INSERT INTO enquiries (id, user_id, contact_name, contact_email, contact_phone, destination, depart_date, return_date, budget_cents, notes, source, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id,
      userId,
      data.contact.name,
      data.contact.email,
      data.contact.phone || null,
      data.destination,
      data.depart,
      data.ret,
      data.budget === null ? null : data.budget * 100,
      data.notes || null,
      data.source,
      nowIso(),
    );
    const ins = "INSERT INTO enquiry_travellers (enquiry_id, given_names, surname, dob, passport_expiry) VALUES (?, ?, ?, ?, ?)";
    for (const t of data.travellers) run(ins, id, t.givenNames, t.surname, t.dob || null, t.passportExpiry || null);
    return id;
  });
}

export function listEnquiries(filter: { status?: EnquiryStatus | "open" } = {}): EnquiryRow[] {
  if (filter.status === "open") return all<EnquiryRow>(`${SELECT} WHERE e.status IN ('new','quoting') ORDER BY e.created_at DESC`);
  if (filter.status) return all<EnquiryRow>(`${SELECT} WHERE e.status = ? ORDER BY e.created_at DESC`, filter.status);
  return all<EnquiryRow>(`${SELECT} ORDER BY e.created_at DESC LIMIT 200`);
}

export function getEnquiry(id: string) {
  const row = get<EnquiryRow & { userId: string | null }>(`${SELECT.replace("SELECT e.id,", "SELECT e.id, e.user_id AS userId,")} WHERE e.id = ?`, id);
  if (!row) return undefined;
  const travellers = all<{ givenNames: string; surname: string; dob: string | null; passportExpiry: string | null }>(
    "SELECT given_names AS givenNames, surname, dob, passport_expiry AS passportExpiry FROM enquiry_travellers WHERE enquiry_id = ? ORDER BY id",
    id,
  );
  return { ...row, travellers };
}

export function countOpenEnquiries() {
  return get<{ n: number }>("SELECT COUNT(*) AS n FROM enquiries WHERE status = 'new'")!.n;
}

export function updateEnquiry(id: string, patch: { status?: EnquiryStatus; assignedTo?: string }) {
  if (patch.status) run("UPDATE enquiries SET status = ? WHERE id = ?", patch.status, id);
  if (patch.assignedTo) run("UPDATE enquiries SET assigned_to = ? WHERE id = ?", patch.assignedTo, id);
}

export function enquiriesForUser(userId: string) {
  return all<Pick<EnquiryRow, "id" | "destination" | "departDate" | "returnDate" | "status" | "createdAt">>(
    "SELECT id, destination, depart_date AS departDate, return_date AS returnDate, status, created_at AS createdAt FROM enquiries WHERE user_id = ? AND status IN ('new','quoting') ORDER BY created_at DESC",
    userId,
  );
}
