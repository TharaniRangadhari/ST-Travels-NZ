import { expect, test } from "@playwright/test";
import { expectAccessible } from "./helpers";

for (const path of ["/", "/overseas", "/plan", "/enquiry", "/legal", "/login", "/signup"]) {
  test(`[TC-209 TC-271] ${path} loads, is accessible and offers a quote`, async ({ page }) => {
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /get a quote/i }).first()).toBeVisible();
    await expectAccessible(page);
  });
}

test("[TC-273] private pages redirect to sign in", async ({ page }) => {
  await page.goto("/trips");
  await expect(page).toHaveURL(/\/login\?next=%2Ftrips/);
});

test("[TC-275] unknown pages return a friendly 404", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res?.status()).toBe(404);
});

test("[TC-021 TC-022] enquiry form shows errors and then sends", async ({ page }) => {
  await page.goto("/enquiry?to=Rarotonga");
  await page.getByRole("button", { name: /send/i }).click();
  await expect(page.getByRole("alert").first()).toBeVisible();

  const d = new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10);
  const r = new Date(Date.now() + 67 * 86_400_000).toISOString().slice(0, 10);
  await page.locator("#depart").fill(d);
  await page.locator("#ret").fill(r);
  await page.locator("#cname").fill("E2E Tester");
  await page.locator("#cemail").fill("e2e@example.test");
  await page.locator("#g0").fill("E2E");
  await page.locator("#s0").fill("Tester");
  await page.locator("#m0").check();
  await page.getByRole("button", { name: /send/i }).click();
  await expect(page.getByText(/ENQ-\d+/)).toBeVisible();
});

test("trip assistant answers a question", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Ask about your trip" }).click();
  const box = page.getByRole("textbox").last();
  await box.fill("how much luggage can i bring");
  await box.press("Enter");
  await expect(page.getByText(/baggage|luggage/i).last()).toBeVisible();
});

test("[TC-256] skip link moves focus to the main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

test("[TC-246] current page is marked in the menu", async ({ page }) => {
  await page.goto("/overseas");
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Overseas" })).toHaveAttribute("aria-current", "page");
});

test("[TC-052 TC-167 TC-333 TC-053] planner replies are labelled, say prices aren't confirmed, and hand off to a quote", async ({ page }) => {
  await page.goto("/plan");
  const box = page.getByRole("textbox").first();
  await box.fill("A long weekend in Queenstown");
  await box.press("Enter");
  // Drafted by AI where it's on, otherwise answered from the question bank: labelled either way.
  await expect(page.getByText(/(AI draft|From our advisors' answers) · prices not confirmed/).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('a[href*="source=plan"]').first()).toBeVisible();
});

test("[TC-289] planner starter questions come from the question bank and are answered from it", async ({ page }) => {
  await page.goto("/plan");
  await page.getByRole("button", { name: /What are the visa rules for the USA/ }).click();
  await expect(page.getByText("From our advisors' answers · prices not confirmed")).toBeVisible();
  await expect(page.getByRole("link", { name: /US Department of State/ })).toHaveAttribute("href", /^https:\/\//);
  await expectAccessible(page);
});

test("[TC-057] when the planner can't draft, it offers bank questions and an advisor", async ({ page }) => {
  await page.goto("/plan");
  const box = page.getByRole("textbox").first();
  await box.fill("Tell me about llamas in Peru");
  await box.press("Enter");
  await expect(page.getByText(/I can't draft a new plan right now/)).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: /Two weeks in Japan in cherry blossom season/ }).click();
  await expect(page.getByText(/first-timer's two weeks in Japan/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Ask an ST advisor" }).first()).toBeVisible();
});

test("[TC-274] sign-in ignores a return address on another site", async ({ page }) => {
  await page.goto("/login?next=https://evil.example/steal");
  await page.getByLabel("Email").fill("aroha@example.test");
  await page.getByLabel("Password").fill("TripHub-demo-2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/localhost:\d+\/trips/);
});
