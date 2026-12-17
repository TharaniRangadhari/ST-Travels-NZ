import { expect, test } from "../support/fixtures";

// A signed-in client's trips.
test.describe("client trips", () => {
  test("a client sees their own trips and opens one", async ({ signInAs, trips, page }) => {
    await signInAs("client");
    await trips.open();
    await expect(trips.card("TRP-1042")).toBeVisible();
    await trips.card("TRP-1042").click();
    await expect(page).toHaveURL(/\/trips\/TRP-1042$/);
    await expect(trips.heading()).toContainText("Gold Coast");
  });

  test("[TC-007] a client can't open another client's trip", async ({ signInAs, trips, page }) => {
    await signInAs("client");
    // TRP-1029 belongs to another demo client: the page doesn't admit it exists.
    const res = await page.goto("/trips/TRP-1029");
    expect(res?.status()).toBe(404);
    await expect(page.getByText("Business trip to Singapore")).toHaveCount(0);
  });

  test("[TC-010] a client can't open the advisor workbench", async ({ signInAs, page }) => {
    await signInAs("client");
    const res = await page.goto("/advisor/plan-questions");
    expect(res?.status()).toBe(403);
  });
});
