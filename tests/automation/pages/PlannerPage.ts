import { expect, type Locator, type Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/** The AI trip planner (/plan) and its question bank starters. */
export class PlannerPage extends BasePage {
  protected readonly path = "/plan";
  readonly messageBox: Locator;
  readonly sendButton: Locator;
  readonly starters: Locator;
  readonly replies: Locator;
  readonly handOverButton: Locator;

  constructor(page: Page) {
    super(page);
    this.messageBox = page.locator("#msg");
    this.sendButton = page.getByRole("button", { name: "Send" });
    this.starters = page.getByText("Try one of these").locator("..").getByRole("button");
    // Replies sit in the chat log; each has its own "Ask an ST advisor" or suggestion buttons.
    this.replies = page.getByRole("region", { name: "Trip planner chat" }).locator("div.rounded-bl-sm");
    this.handOverButton = page.getByRole("link", { name: "Hand over to an advisor" });
  }

  starter(question: string | RegExp) {
    return this.starters.filter({ hasText: question });
  }

  async ask(text: string) {
    await this.messageBox.fill(text);
    await this.sendButton.click();
  }

  /** The newest reply, once the planner has finished drafting. */
  async latestReply() {
    await expect(this.page.getByRole("status").filter({ hasText: "Drafting…" })).toHaveCount(0, { timeout: 30_000 });
    return this.replies.last();
  }

  bankBadge(reply: Locator) {
    return reply.getByText("From our advisors' answers · prices not confirmed");
  }

  suggestion(reply: Locator, question: string | RegExp) {
    return reply.getByRole("button", { name: question });
  }
}
