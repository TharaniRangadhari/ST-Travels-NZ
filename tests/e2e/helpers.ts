import { expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Demo accounts come from lib/server/db/seed.ts (fake data, local and CI only).
export const DEMO_PASSWORD = "TripHub-demo-2026";
export const CLIENT = "aroha@example.test";
export const ADVISOR = "priya@example.test";

export async function signIn(page: Page, email: string, next = "/", password = DEMO_PASSWORD) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"));
}

/** Ends the browser session (cookies are per test context, so this is only needed mid-test). */
export async function signOut(page: Page) {
  await page.context().clearCookies();
}

/** A date `days` from today as yyyy-mm-dd. */
export const isoInDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

/** Fails on serious or critical WCAG 2.1 AA problems. */
export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
}
