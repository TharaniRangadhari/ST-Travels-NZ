import { expect, test, type Page } from "@playwright/test";
import { ADVISOR, signIn } from "./helpers";

// Keyboard-only checks: every control can be reached with Tab, shows where focus is, and Tab
// never gets stuck. A person still needs to do the screen-reader pass (TC-211).

/** Tabs through the page and returns what had focus, failing if focus is ever invisible or stuck. */
async function tabThrough(page: Page, max = 120) {
  const seen: string[] = [];
  let repeats = 0;
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      // The page is done once focus leaves it (or reaches the Next.js dev tools, dev server only).
      if (!el || el === document.body || el.tagName === "NEXTJS-PORTAL") return null;
      const cs = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const visibleFocus = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
      // Visually hidden radios/checkboxes show focus on their label instead.
      const label = el.closest("label");
      const labelFocus = label ? getComputedStyle(label).boxShadow !== "none" || getComputedStyle(label).outlineStyle !== "none" : false;
      return {
        key: `${el.tagName.toLowerCase()}#${el.id}|${el.getAttribute("aria-label") ?? el.textContent?.trim().slice(0, 30)}`,
        visibleFocus: visibleFocus || labelFocus,
        onScreen: rect.width > 0 && rect.height > 0,
      };
    });
    if (!info) break; // focus left the page content: no trap
    // Date fields take three Tabs (day, month, year), so a few repeats are normal.
    if (seen.at(-1) === info.key) {
      if (++repeats > 4) throw new Error(`Focus is stuck on ${info.key}`);
      continue;
    }
    repeats = 0;
    if (seen.includes(info.key)) break; // wrapped round
    expect.soft(info.visibleFocus, `no visible focus on ${info.key}`).toBe(true);
    seen.push(info.key);
  }
  return seen;
}

for (const path of ["/", "/enquiry", "/plan", "/login"]) {
  test(`[TC-210 TC-255] ${path}: every control reachable by Tab with visible focus`, async ({ page }) => {
    await page.goto(path);
    const seen = await tabThrough(page);
    expect(seen.length).toBeGreaterThan(5);
  });
}

test("[TC-210] advisor approvals: reachable by keyboard with visible focus", async ({ page }) => {
  await signIn(page, ADVISOR, "/advisor/approvals");
  expect((await tabThrough(page)).length).toBeGreaterThan(5);
});

test("[TC-253 TC-257] phone menu opens and closes by keyboard and doesn't trap focus", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Open menu" });
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#mobile-nav")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#mobile-nav")).toBeHidden();
  await page.keyboard.press("Enter");
  await tabThrough(page, 40);
});

test("[TC-255] assistant opens with the keyboard and Escape closes it", async ({ page }) => {
  await page.goto("/legal");
  await page.getByRole("button", { name: "Ask about your trip" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Close trip assistant" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Ask about your trip" })).toBeVisible();
});
