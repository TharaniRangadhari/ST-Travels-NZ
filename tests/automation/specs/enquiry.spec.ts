import { expect, test } from "../support/fixtures";
import { enquiryData, isoInDays } from "../support/test-data";

// The quote request form, from a visitor's point of view and then the advisor's.
test.describe("quote requests", () => {
  test("[TC-022] an empty form lists what's missing", async ({ enquiry }) => {
    await enquiry.open();
    await enquiry.sendButton.click();
    await expect(enquiry.errorSummary).toBeVisible();
    await expect(enquiry.destination).toHaveAttribute("aria-invalid", "true");
  });

  test("[TC-023] a return date before departure is refused", async ({ enquiry }) => {
    await enquiry.open();
    await enquiry.fill(enquiryData({ depart: isoInDays(60), ret: isoInDays(50) }));
    await enquiry.sendButton.click();
    await expect(enquiry.ret).toHaveAttribute("aria-invalid", "true");
  });

  test("[TC-021 TC-034] a visitor's request reaches the advisor's inbox", async ({ enquiry, signInAs, page }) => {
    const data = enquiryData({ destination: "Aitutaki, Cook Islands" });
    await enquiry.open();
    await enquiry.fill(data);
    const ref = await enquiry.submit();

    await signInAs("advisor");
    await page.goto("/advisor/enquiries?status=all");
    const card = page.locator("article, li").filter({ hasText: ref }).first();
    await expect(card).toContainText("Aitutaki, Cook Islands");
    await expect(card.getByRole("link", { name: /Build quote/ })).toHaveAttribute("href", `/advisor/quotes/new?enquiry=${ref}`);
  });

  test("[TC-033] a signed-in client's details are filled in for them", async ({ enquiry, signInAs }) => {
    await signInAs("client");
    await enquiry.open();
    await expect(enquiry.contactEmail).toHaveValue("aroha@example.test");
  });
});
