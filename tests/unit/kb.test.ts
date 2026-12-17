import { afterEach, describe, expect, it, vi } from "vitest";
import { answer, getIndexStats, searchFaqs } from "@/lib/kb";

describe("trip assistant knowledge base", () => {
  it("loads the seeded FAQs", () => {
    const stats = getIndexStats();
    expect(stats.faqs).toBeGreaterThan(30);
    expect(stats.categories).toBeGreaterThan(5);
  });

  it.each([
    ["can I get my money back if I cancel", "changes-02"],
    ["how much luggage can i bring", "baggage-01"],
    ["do i need a visa for japan", "documents-01"],
    ["talk to a human", "about-01"],
  ])("answers %j from FAQ %s", async (q, id) => {
    const r = await answer(q);
    expect(r.answer.source).toBe("faq");
    expect(r.answer.source === "faq" && r.answer.faqId).toBe(id);
  });

  afterEach(() => vi.unstubAllGlobals());

  it("[TC-170] falls back instead of guessing", async () => {
    // No place matches: stub the place-search services so the test never waits on the internet
    // (it used to call Photon live and time out when that service was slow; defect D-17).
    vi.stubGlobal("fetch", async () => Response.json({ features: [], results: [] }));
    expect((await answer("what's the meaning of life")).answer.source).toBe("fallback");
  });

  it("ranks search results", () => {
    expect(searchFaqs("what deposit do I pay")[0]?.faq.id).toBe("payments-01");
  });
});
