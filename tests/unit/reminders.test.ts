import { describe, expect, it } from "vitest";
import { get } from "@/lib/server/db";
import { listOutbox } from "@/lib/server/integrations/email";
import { sendDueReminders } from "@/lib/server/repo/reminders";

describe("reminder emails", () => {
  it("[TC-102 TC-103 TC-104 TC-110 TC-114] emails reminders due within 3 days, once, skips done ones, and never includes passport numbers", async () => {
    // Seed: TRP-1042 passport check due 2027-01-15; TRP-1038 ESTA (done) 2027-01-04, check-in 2027-01-17.
    const sent = await sendDueReminders(new Date("2027-01-13T00:00:00Z"));
    expect(sent).toBe(1);
    const mail = listOutbox(1)[0];
    expect(mail.to).toBe("aroha@example.test");
    expect(mail.subject).toContain("Passport check");
    expect(mail.body).toContain("/trips/TRP-1042");
    expect(mail.body).not.toMatch(/TEST\d{5}/);
    expect(get<{ e: string | null }>("SELECT emailed_at AS e FROM reminders WHERE id = 'r1038-1'")!.e).toBeNull();

    expect(await sendDueReminders(new Date("2027-01-13T00:00:00Z"))).toBe(0);
    expect(await sendDueReminders(new Date("2027-01-14T12:00:00Z"))).toBe(1); // check-in 17/01 now in range
  });
});
