import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

export class HomePage extends BasePage {
  protected readonly path = "/";
  readonly nzPlaceCards: Locator;
  readonly popularRoutes: Locator;
  readonly photoCredits: Locator;

  constructor(page: Page) {
    super(page);
    this.nzPlaceCards = page.locator('a[href*="type=places&scope=nz"]');
    this.popularRoutes = page.locator('a[href*="type=flights&scope=nz"]');
    this.photoCredits = page.getByText(/Photos?:/).filter({ has: page.locator('a[href*="commons.wikimedia.org"]') });
  }

  placeCard(name: string) {
    return this.nzPlaceCards.filter({ hasText: name }).first();
  }
}
