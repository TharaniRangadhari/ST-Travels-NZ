import { expect, test } from "@playwright/test";
import { ADVISOR, CLIENT, expectAccessible, isoInDays, signIn } from "./helpers";

test("[TC-001 TC-007 TC-010 TC-300 TC-304 TC-035] client sees only their own trips, with masked passports", async ({ page }) => {
  await signIn(page, CLIENT, "/trips");
  await expect(page.getByRole("heading", { name: /my trips/i })).toBeVisible();
  await expectAccessible(page);
  await page.goto("/trips/TRP-1042");
  await expect(page.getByText("Family winter trip to Gold Coast")).toBeVisible();
  await expect(page.getByText(/•••••\w{4}/).first()).toBeVisible();
  await expect(page.getByText(/TEST\d{5}/)).toHaveCount(0);
  await expectAccessible(page);
  const other = await page.goto("/trips/TRP-1029");
  expect(other?.status()).toBe(404);
  const adv = await page.goto("/advisor");
  expect(adv?.status()).toBe(403);
});

test("[TC-002 TC-209 TC-267] advisor workbench pages load and are accessible", async ({ page }) => {
  await signIn(page, ADVISOR, "/advisor");
  for (const path of ["/advisor", "/advisor/enquiries", "/advisor/approvals", "/advisor/alerts", "/advisor/quotes/new", "/advisor/faqs", "/advisor/plan-questions", "/advisor/outbox"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await expectAccessible(page);
  }
});

test("[TC-004] wrong password is rejected", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(CLIENT);
  await page.getByLabel("Password").fill("not-the-password-1");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /don't match/i })).toBeVisible();
});

test("[TC-265 TC-266 TC-018] account menu and sign out", async ({ page }) => {
  await signIn(page, CLIENT, "/account");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();
  await page.goto("/trips");
  await expect(page).toHaveURL(/\/login/);
});

test("[TC-301] a new client with no trips sees a helpful empty state", async ({ page }) => {
  await page.goto("/signup?next=/trips");
  await page.getByLabel("Your name").fill("Empty Client");
  await page.getByLabel("Email").fill(`empty-${Date.now()}@example.test`);
  await page.getByLabel("Password").fill("empty-client-123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "No trips yet" })).toBeVisible();
});

test("[TC-198 TC-264] script typed into a form shows as text and never runs", async ({ page }) => {
  const evil = '<img src=x onerror="window.__xss=1">';
  await page.goto("/");
  const res = await page.request.post("/api/enquiries", {
    headers: { origin: new URL(page.url()).origin },
    data: { destination: evil, depart: isoInDays(40), ret: isoInDays(45), budget: null, notes: evil, contact: { name: evil, email: "xss@example.test", phone: "" }, travellers: [{ givenNames: "X", surname: "S", matchesPassport: true }], source: "Enquiry form" },
  });
  expect(res.status()).toBe(201);
  await signIn(page, ADVISOR, "/advisor/enquiries?status=all");
  await expect(page.getByText(evil).first()).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
});
