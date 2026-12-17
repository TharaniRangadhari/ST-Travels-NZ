import { describe, expect, it } from "vitest";
import { depositSchema, enquirySchema, fieldErrors, passwordSchema, signupSchema } from "@/lib/validation";

const enquiry = {
  destination: "Fiji",
  depart: "2027-06-01",
  ret: "2027-06-08",
  budget: null,
  notes: "",
  contact: { name: "Test Person", email: "Test@Example.TEST ", phone: "" },
  travellers: [{ givenNames: "Test", surname: "Person", matchesPassport: true }],
  source: "Enquiry form",
};

describe("validation", () => {
  it("accepts a valid enquiry and normalises the email", () => {
    const r = enquirySchema.safeParse(enquiry);
    expect(r.success).toBe(true);
    expect(r.data?.contact.email).toBe("test@example.test");
  });

  it("[TC-023] rejects a return date before departure, with a field path", () => {
    const r = enquirySchema.safeParse({ ...enquiry, ret: "2027-05-01" });
    expect(r.success).toBe(false);
    expect(Object.keys(fieldErrors(r.error!))).toContain("ret");
  });

  it("requires travellers to confirm passport names", () => {
    const r = enquirySchema.safeParse({ ...enquiry, travellers: [{ ...enquiry.travellers[0], matchesPassport: false }] });
    expect(fieldErrors(r.error!)).toHaveProperty("travellers.0.matchesPassport");
  });

  it("[TC-015] enforces password strength", () => {
    expect(passwordSchema.safeParse("short1").success).toBe(false);
    expect(passwordSchema.safeParse("onlyletterslong").success).toBe(false);
    expect(passwordSchema.safeParse("letters-and-123").success).toBe(true);
    expect(signupSchema.safeParse({ name: "A B", email: "a@b.test", password: "letters-and-123" }).success).toBe(true);
  });

  it("requires terms acceptance before a deposit", () => {
    expect(depositSchema.safeParse({ optionId: "f1", acceptTerms: false, idempotencyKey: "abcdefgh12" }).success).toBe(false);
  });
});
