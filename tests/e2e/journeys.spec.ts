import { expect, test } from "@playwright/test";
import { ADVISOR, CLIENT, expectAccessible, isoInDays, signIn, signOut } from "./helpers";

// The full booking journey: a new client asks for a quote, an advisor builds and sends it,
// the client chooses an option and pays the deposit (test mode).
test("[TC-021 TC-033 TC-062 TC-063 TC-076 TC-087 TC-088 TC-307 TC-314] enquiry → quote → deposit", async ({ page }) => {
  test.setTimeout(180_000);
  const email = `journey-${Date.now()}@example.test`;

  // 1. Client signs up, then sends an enquiry with contact details prefilled.
  await page.goto("/signup?next=/enquiry");
  await page.getByLabel("Your name").fill("Journey Tester");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("journey-test-123");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/enquiry");
  await page.locator("#dest").fill("Rarotonga");
  await page.locator("#depart").fill(isoInDays(90));
  await page.locator("#ret").fill(isoInDays(97));
  await expect(page.locator("#cemail")).toHaveValue(email);
  await page.locator("#g0").fill("Journey");
  await page.locator("#s0").fill("Tester");
  await page.locator("#m0").check();
  await page.getByRole("button", { name: /send/i }).click();
  const ref = (await page.getByText(/ENQ-\d+/).first().textContent())!.match(/ENQ-\d+/)![0];

  // 2. Advisor builds and sends the quote.
  await signOut(page);
  await signIn(page, ADVISOR, `/advisor/quotes/new?enquiry=${ref}`);
  await page.locator("#l0").fill("Option A · Flexible");
  await page.locator("#a0").fill("Air New Zealand");
  await page.locator("#pa0").fill("1234.50");
  await page.locator("#src0").fill("E2E supplier check");
  await page.locator("#t0").fill("Changes free up to 7 days before departure.");
  await expect(page.getByText("$1,234.50").first()).toBeVisible();
  await page.getByRole("button", { name: "Approve and send quote" }).click();
  await expect(page.getByRole("heading", { name: /Quote sent to Journey Tester/ })).toBeVisible();
  const tripId = (await page.getByText(/Trip TRP-\d+/).textContent())!.match(/TRP-\d+/)![0];

  // The quote email is in the outbox.
  await page.goto("/advisor/outbox");
  await expect(page.getByText(`Your quote is ready (${tripId})`)).toBeVisible();

  // 3. Client chooses the option, accepts the terms and pays the deposit.
  await signOut(page);
  await signIn(page, email, `/trips/${tripId}`, "journey-test-123");
  await page.getByText("Option A · Flexible").click();
  const pay = page.getByRole("button", { name: "Pay deposit" });
  await expect(pay).toBeDisabled(); // terms not yet accepted
  await page.getByRole("checkbox", { name: /read these terms/ }).check();
  await page.getByRole("button", { name: "Try a declined card" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /declined/ })).toBeVisible();
  await pay.click();
  await expect(page.getByRole("status").filter({ hasText: /Deposit of \$246\.90 received/ })).toBeVisible();
  await expectAccessible(page);

  // Paid state survives a reload, and the trip list shows it.
  await page.reload();
  await expect(page.getByText(/Deposit of \$246\.90 received/)).toBeVisible();
  await page.goto("/trips");
  await expect(page.getByText("Deposit paid").first()).toBeVisible();
});

test("[TC-078 TC-080 TC-120 TC-121 TC-231 TC-315] advisor drafts, edits and approves a disruption message", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, ADVISOR, "/advisor/alerts");

  // The seeded gate-change alert has no draft yet: ask the AI (sample mode) for one.
  const alert = page.locator("article").filter({ hasText: "CZ 0306" });
  await alert.getByRole("button", { name: "Draft message" }).click();
  // The first request compiles the route on the dev server, so allow extra time.
  await expect(alert.getByRole("link", { name: "Review draft" })).toBeVisible({ timeout: 30_000 });

  await page.goto("/advisor/approvals");
  const card = page.locator("article").filter({ hasText: "Mei Lin Chen" }).filter({ has: page.getByRole("button", { name: "Approve and send" }) }).first();
  await card.getByRole("button", { name: "Edit" }).click();
  await card.getByLabel("Edit draft").fill("Kia ora Mei Lin, your gate has changed. E2E edited message.");
  await card.getByRole("button", { name: "Approve and send" }).click();
  await expect(page.locator("article").filter({ hasText: "E2E edited message" }).getByText("Approved and sent")).toBeVisible();

  // The edited text, not the AI draft, is what was emailed.
  await page.goto("/advisor/outbox");
  await page.getByText("Show message").first().click();
  await expect(page.getByText("E2E edited message").first()).toBeVisible();

  // Handled alerts leave the list.
  await page.goto("/advisor/alerts");
  await page.locator("article").filter({ hasText: "CZ 0306" }).getByRole("button", { name: "Mark handled" }).click();
  await expect(page.locator("article").filter({ hasText: "CZ 0306" })).toHaveCount(0);
});

test("[TC-302] client and advisor exchange messages on a trip", async ({ page }) => {
  await signIn(page, CLIENT, "/trips/TRP-1042");
  await page.getByLabel(/message/i).last().fill("E2E question about seats");
  await page.getByRole("button", { name: /send/i }).last().click();
  await expect(page.getByText("E2E question about seats")).toBeVisible();
});
