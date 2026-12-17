import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/** A client's trips list (/trips) and trip pages (/trips/TRP-…). */
export class TripsPage extends BasePage {
  protected readonly path = "/trips";
  readonly tripCards: Locator;

  constructor(page: Page) {
    super(page);
    this.tripCards = page.locator('a[href^="/trips/TRP-"]');
  }

  card(tripId: string) {
    return this.page.locator(`a[href="/trips/${tripId}"]`);
  }

  async openTrip(tripId: string) {
    await this.page.goto(`/trips/${tripId}`);
  }

  messageBox() {
    return this.page.getByLabel(/message/i).last();
  }
}
