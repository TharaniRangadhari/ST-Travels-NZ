import type { Locator, Page } from "@playwright/test";
import { BasePage } from "./BasePage";

/** Search results for places and sample flights (/search). */
export class SearchPage extends BasePage {
  protected readonly path = "/search";
  readonly sampleFareNotice: Locator;
  readonly fareCards: Locator;

  constructor(page: Page) {
    super(page);
    this.sampleFareNotice = page.getByText("Sample fares, not live prices.");
    this.fareCards = page.getByText("Sample fare from");
  }

  openPlace(q: string, scope: "world" | "nz" = "world") {
    return this.open(`?${new URLSearchParams({ type: "places", q, ...(scope === "nz" ? { scope } : {}) })}`);
  }

  openFlights(from: string, to: string, opts: { adults?: number; children?: number; trip?: "return" | "oneway" } = {}) {
    const p = new URLSearchParams({ type: "flights", from, to, trip: opts.trip ?? "return", adults: String(opts.adults ?? 2), children: String(opts.children ?? 0) });
    return this.open(`?${p}`);
  }

  requestQuoteLinks() {
    // Links that carry the trip into the quote form (not the header's plain "Get a quote").
    return this.page.locator('main a[href^="/enquiry?"]');
  }
}
