import { expect, type Locator, type Page } from "@playwright/test";

/** The floating trip assistant ("Ask about your trip") on public pages. */
export class AssistantWidget {
  readonly launcher: Locator;
  readonly panel: Locator;
  readonly input: Locator;

  constructor(readonly page: Page) {
    this.launcher = page.getByRole("button", { name: /Ask about your trip|Close trip assistant/ });
    this.panel = page.getByRole("dialog", { name: "Trip assistant" });
    this.input = page.locator("#chat-input");
  }

  async open() {
    await this.launcher.click();
    // The panel's code loads on first open.
    await expect(this.panel).toBeVisible({ timeout: 15_000 });
  }

  async ask(question: string) {
    await this.input.fill(question);
    await this.input.press("Enter");
  }

  messages() {
    return this.panel.locator("p, div").filter({ hasText: /\w/ });
  }

  async close() {
    await this.page.keyboard.press("Escape");
    await expect(this.panel).toBeHidden();
  }
}
