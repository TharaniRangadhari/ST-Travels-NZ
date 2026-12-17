import { describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/server/auth/password";
import { createUser, deleteClient } from "@/lib/server/repo/users";
import { canViewTrip, depositCents, getTrip, optionTotalCents, recordPayment } from "@/lib/server/repo/trips";
import { createEnquiry, getEnquiry } from "@/lib/server/repo/enquiries";
import { decideDraft, getDraft } from "@/lib/server/repo/workbench";
import type { SessionUser } from "@/lib/types";
import { all } from "@/lib/server/db";
import { decrypt } from "@/lib/server/crypto";

const advisor: SessionUser = { id: "u-priya", email: "priya@example.test", name: "Priya Sharma", role: "advisor" };
const client: SessionUser = { id: "u-aroha", email: "aroha@example.test", name: "Aroha Ngata", role: "client" };

describe("data access", () => {
  it("only lets owners and advisors see a trip", () => {
    expect(canViewTrip(client, getTrip("TRP-1042")!)).toBe(true);
    expect(canViewTrip(client, getTrip("TRP-1029")!)).toBe(false);
    expect(canViewTrip(advisor, getTrip("TRP-1029")!)).toBe(true);
  });

  it("[TC-062 TC-099] calculates totals and deposits in cents", () => {
    const trip = getTrip("TRP-1042")!;
    const opt = trip.quote!.options[0];
    const total = optionTotalCents(opt, trip.adults, trip.children);
    expect(total).toBe(opt.perAdultCents * trip.adults + opt.perChildCents * trip.children);
    expect(Number.isInteger(depositCents(total, 20))).toBe(true);
  });

  it("[TC-033 TC-202] links earlier enquiries when the client signs up, and deletes cleanly", async () => {
    const enq = createEnquiry(
      { destination: "Fiji", depart: "2027-06-01", ret: "2027-06-08", budget: null, notes: "", contact: { name: "New Client", email: "new@example.test", phone: "" }, travellers: [{ givenNames: "New", surname: "Client", matchesPassport: true }], source: "Enquiry form" },
      null,
    );
    expect(getEnquiry(enq)!.userId).toBeNull();
    const user = createUser({ name: "New Client", email: "new@example.test", passwordHash: await hashPassword("letters-and-123") });
    expect(getEnquiry(enq)!.userId).toBe(user.id);
    expect(deleteClient(user.id).deleted).toBe(true);
    expect(getEnquiry(enq)!.contactEmail).toBe("deleted@invalid");
  });

  it("[TC-082] decides a draft only once", () => {
    const draft = getDraft("DR-87")!;
    expect(draft.status).toBe("pending");
    expect(decideDraft("DR-87", "rejected", draft.body, advisor)).toBe(true);
    expect(decideDraft("DR-87", "approved", draft.body, advisor)).toBe(false);
  });

  it("[TC-040 TC-041] stores passport numbers encrypted, never in plain text", () => {
    const rows = all<{ enc: string | null; last4: string }>("SELECT passport_number_enc AS enc, passport_last4 AS last4 FROM travellers WHERE passport_number_enc IS NOT NULL");
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) {
      expect(r.enc).toMatch(/^v1\./);
      expect(r.enc).not.toContain(r.last4);
      expect(decrypt(r.enc!).endsWith(r.last4)).toBe(true);
    }
  });

  it("refuses to delete a client with a paid booking", () => {
    const trip = getTrip("TRP-1042")!;
    recordPayment({ tripId: trip.id, optionId: "f1", amountCents: 100, idempotencyKey: "unit-test-key-1", provider: "test", providerRef: "x", status: "succeeded" });
    expect(deleteClient(trip.userId).deleted).toBe(false);
  });
});
