import { expect, test } from "../support/fixtures";

// Site-wide navigation: the header menu reaches every public section.
test.describe("site navigation", () => {
  const sections = [
    { link: "New Zealand", url: /\/$/ },
    { link: "Overseas", url: /\/overseas$/ },
    { link: "Plan a trip", url: /\/plan$/ },
    { link: "Get a quote", url: /\/enquiry$/ },
  ];

  for (const { link, url } of sections) {
    test(`[TC-246] header link "${link}" opens its page and is marked current`, async ({ home, page }) => {
      await home.open("?from=nav");
      await home.navLink(link).click();
      await expect(page).toHaveURL(url);
      await expect(home.navLink(link)).toHaveAttribute("aria-current", "page");
    });
  }

  test("[TC-273] signing in from a private page returns there", async ({ auth, page }) => {
    await page.goto("/trips");
    await expect(page).toHaveURL(/\/login\?next=%2Ftrips/);
    await auth.email.fill("aroha@example.test");
    await auth.password.fill("TripHub-demo-2026");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/trips$/);
  });
});
