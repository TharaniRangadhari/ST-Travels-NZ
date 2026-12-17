import { expect, test } from "../support/fixtures";

// Place and flight search. Flights are samples: the page must say so.
test.describe("search", () => {
  test("[TC-283] a known destination shows its notes and a way to get a quote", async ({ search }) => {
    await search.openPlace("Rarotonga");
    await expect(search.heading()).toContainText("Rarotonga");
    await expect(search.requestQuoteLinks().first()).toBeVisible();
  });

  test("sample flights Auckland → Sydney are labelled as samples, cheapest first", async ({ search }) => {
    await search.openFlights("Auckland (AKL)", "Sydney (SYD)");
    await expect(search.sampleFareNotice).toBeVisible();
    const count = await search.fareCards.count();
    expect(count).toBeGreaterThan(1);
    const fares = await search.page.locator("text=Sample fare from").locator("xpath=following-sibling::*[1]").allTextContents();
    const amounts = fares.map((f) => Number(f.replace(/[^\d.]/g, ""))).filter((n) => n > 0);
    expect(amounts).toEqual([...amounts].sort((a, b) => a - b));
  });

  test("[TC-286] the same airport at both ends is refused politely", async ({ search }) => {
    await search.openFlights("Auckland (AKL)", "Auckland (AKL)");
    await expect(search.heading()).toContainText("very close together");
  });

  test("requesting a sample flight opens the quote form filled in", async ({ search, enquiry, page }) => {
    await search.openFlights("Auckland (AKL)", "Rarotonga (RAR)");
    await search.requestQuoteLinks().first().click();
    await expect(page).toHaveURL(/\/enquiry\?/);
    await expect(enquiry.notes).toHaveValue(/Interested in/);
  });
});
