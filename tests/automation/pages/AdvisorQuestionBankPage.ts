import { expect, type Locator, type Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export interface QuestionForm {
  label: string;
  question: string;
  answer: string;
  days?: string[]; // "Day 1: plan"
  sources?: string[]; // "Label | https://…"
  keywords?: string[];
  starter?: boolean;
}

/** The advisor's planner question bank (/advisor/plan-questions). */
export class AdvisorQuestionBankPage extends BasePage {
  protected readonly path = "/advisor/plan-questions";
  readonly addButton: Locator;
  readonly entries: Locator;

  constructor(page: Page) {
    super(page);
    this.addButton = page.getByRole("button", { name: "Add a question" });
    this.entries = page.locator("article");
  }

  entry(question: string) {
    return this.entries.filter({ has: this.page.getByRole("heading", { name: question, exact: true }) });
  }

  private async fillForm(form: Locator, q: Partial<QuestionForm>) {
    if (q.label !== undefined) await form.getByLabel("Label", { exact: true }).fill(q.label);
    if (q.question !== undefined) await form.getByLabel("Question", { exact: true }).fill(q.question);
    if (q.answer !== undefined) await form.getByLabel("Answer", { exact: true }).fill(q.answer);
    if (q.days) await form.getByLabel(/Day-by-day plan/).fill(q.days.join("\n"));
    if (q.sources) await form.getByLabel(/Official sources/).fill(q.sources.join("\n"));
    if (q.keywords) await form.getByLabel(/Keywords/).fill(q.keywords.join(", "));
    if (q.starter !== undefined) await form.getByLabel("Show as a starter button").setChecked(q.starter);
  }

  async add(q: QuestionForm) {
    await this.addButton.click();
    const form = this.page.getByRole("form", { name: "New question" });
    await this.fillForm(form, q);
    await form.getByRole("button", { name: "Add question" }).click();
    await expect(this.entry(q.question)).toBeVisible();
  }

  async edit(question: string, changes: Partial<QuestionForm> & { inUse?: boolean }) {
    await this.page.getByRole("button", { name: `Edit ${question}` }).click();
    const form = this.page.getByRole("form", { name: `Edit ${question}` });
    await this.fillForm(form, changes);
    if (changes.inUse !== undefined) await form.getByLabel("In use").setChecked(changes.inUse);
    await form.getByRole("button", { name: "Save" }).click();
    await expect(form).toBeHidden();
  }

  /** Saves the form as it is and returns the error shown for a field. */
  async saveExpectingError(question: string, changes: Partial<QuestionForm>) {
    await this.page.getByRole("button", { name: `Edit ${question}` }).click();
    const form = this.page.getByRole("form", { name: `Edit ${question}` });
    await this.fillForm(form, changes);
    await form.getByRole("button", { name: "Save" }).click();
    await expect(form.getByRole("alert").first()).toBeVisible();
    return form;
  }
}
