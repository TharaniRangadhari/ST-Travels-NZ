import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

/** What every page shares: the site header, the footer and an accessibility check. */
export abstract class BasePage {
  readonly header: Locator;
  readonly mainNav: Locator;
  readonly footer: Locator;

  constructor(readonly page: Page) {
    this.header = page.locator("header").first();
    this.mainNav = page.getByRole("navigation", { name: "Main" });
    this.footer = page.locator("footer").first();
  }

  /** The page's own address. */
  protected abstract readonly path: string;

  async open(query = "") {
    const res = await this.page.goto(this.path + query);
    expect(res?.status(), `${this.path} status`).toBe(200);
    return this;
  }

  heading(name?: string | RegExp) {
    return name ? this.page.getByRole("heading", { level: 1, name }) : this.page.locator("h1").first();
  }

  navLink(name: string) {
    return this.mainNav.getByRole("link", { name, exact: true });
  }

  /** Fails on serious or critical WCAG 2.1 AA problems. */
  async expectAccessible() {
    const { violations } = await new AxeBuilder({ page: this.page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    const serious = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  }
}
