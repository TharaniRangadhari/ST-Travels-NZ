import { expect, test } from "../support/fixtures";

// The home page's content comes from the database (places, routes, destinations).
test.describe("home page", () => {
  test("shows places in Aotearoa, each crediting its photographer", async ({ home }) => {
    await home.open();
    await expect(home.nzPlaceCards).toHaveCount(8);
    await expect(home.placeCard("Milford Sound")).toBeVisible();
    await expect(home.page.locator('a[href*="commons.wikimedia.org/wiki/File:"]')).toHaveCount(8);
  });

  test("a place card opens that place's search page", async ({ home, page }) => {
    await home.open();
    await home.placeCard("Kaikōura").click();
    await expect(page).toHaveURL(/type=places/);
    await expect(home.heading()).toContainText("Kaikōura");
  });

  test("popular routes open sample domestic flights", async ({ home, search, page }) => {
    await home.open();
    await expect(home.popularRoutes).toHaveCount(8);
    await home.popularRoutes.first().click();
    await expect(page).toHaveURL(/type=flights/);
    await expect(search.sampleFareNotice).toBeVisible();
    await expect(search.fareCards.first()).toBeVisible();
  });
});
