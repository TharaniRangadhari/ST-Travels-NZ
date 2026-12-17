import { expect, type Locator, type Page } from "@playwright/test";
import type { EnquiryData } from "../support/test-data";
import { BasePage } from "./BasePage";

/** The quote request form (/enquiry). */
export class EnquiryPage extends BasePage {
  protected readonly path = "/enquiry";
  readonly destination: Locator;
  readonly depart: Locator;
  readonly ret: Locator;
  readonly notes: Locator;
  readonly contactName: Locator;
  readonly contactEmail: Locator;
  readonly sendButton: Locator;
  readonly errorSummary: Locator;

  constructor(page: Page) {
    super(page);
    this.destination = page.locator("#dest");
    this.depart = page.locator("#depart");
    this.ret = page.locator("#ret");
    this.notes = page.locator("#notes");
    this.contactName = page.locator("#cname");
    this.contactEmail = page.locator("#cemail");
    this.sendButton = page.getByRole("button", { name: /send/i });
    this.errorSummary = page.getByRole("alert").filter({ hasNot: page.locator("#__next-route-announcer__") }).first();
  }

  traveller(i: number) {
    return { givenNames: this.page.locator(`#g${i}`), surname: this.page.locator(`#s${i}`), matchesPassport: this.page.locator(`#m${i}`) };
  }

  async fill(data: EnquiryData) {
    await this.destination.fill(data.destination);
    await this.depart.fill(data.depart);
    await this.ret.fill(data.ret);
    await this.notes.fill(data.notes);
    // Signed-in clients get their name and email filled in already.
    if (await this.contactName.isEditable()) await this.contactName.fill(data.name);
    if (await this.contactEmail.isEditable()) await this.contactEmail.fill(data.email);
    const t = this.traveller(0);
    await t.givenNames.fill(data.traveller.givenNames);
    await t.surname.fill(data.traveller.surname);
    await t.matchesPassport.check();
  }

  /** Sends the form and returns the enquiry reference, e.g. ENQ-1007. */
  async submit(): Promise<string> {
    await this.sendButton.click();
    const ref = this.page.getByText(/ENQ-\d+/).first();
    await expect(ref).toBeVisible();
    return (await ref.textContent())!.match(/ENQ-\d+/)![0];
  }
}
