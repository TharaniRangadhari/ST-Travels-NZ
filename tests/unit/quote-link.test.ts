import { describe, expect, it } from "vitest";
import { quoteHref, readQuotePrefill } from "@/lib/quote-link";

describe("quote links", () => {
  it("round-trips what the visitor already told us", () => {
    const href = quoteHref({ to: "Rarotonga", depart: "2027-05-01", ret: "2027-05-08", adults: 2, children: 1, notes: "Beach", source: "plan" });
    expect(readQuotePrefill(href.split("?")[1])).toEqual({ to: "Rarotonga", depart: "2027-05-01", ret: "2027-05-08", adults: 2, children: 1, notes: "Beach", source: "plan" });
  });

  it("links to the plain form when there is nothing to carry", () => {
    expect(quoteHref()).toBe("/enquiry");
  });

  it("ignores malformed or out-of-range values", () => {
    const p = readQuotePrefill("depart=tomorrow&adults=-2&children=50&source=evil&notes=" + "x".repeat(500));
    expect(p.depart).toBeUndefined();
    expect(p.adults).toBeUndefined();
    expect(p.children).toBe(9);
    expect(p.source).toBeUndefined();
    expect(p.notes).toHaveLength(300);
  });
});
