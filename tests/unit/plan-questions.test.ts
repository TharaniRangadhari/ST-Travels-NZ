import { describe, expect, it } from "vitest";
import { all, get } from "@/lib/server/db";
import { migrations } from "@/lib/server/db/migrations";
import { planReply } from "@/lib/server/ai/planner";
import { countriesIn, findAirport, listFeaturedRoutes, listNzPlaces } from "@/lib/server/repo/catalog";
import {
  createPlanQuestion, getPlanQuestion, listPlanQuestions, listPlanStarters, matchPlanQuestion, updatePlanQuestion,
} from "@/lib/server/repo/plan-questions";
import { planQuestionSchema } from "@/lib/validation";

// AI is off in tests (AI_ENABLED unset), which is the planner's fallback path.
const ask = (content: string, questionId?: string) => planReply([{ role: "user", content }], questionId);

describe("planner question bank", () => {
  it("is created and filled on first start, with four starter buttons", () => {
    expect(listPlanQuestions().length).toBeGreaterThanOrEqual(12);
    expect(listPlanStarters().map((s) => s.id)).toEqual(["pq-queenstown-weekend", "pq-gold-coast-family", "pq-mumbai-family-visit", "pq-usa-visa"]);
  });

  it("[TC-052 TC-333] answers a picked starter straight from the bank", async () => {
    const reply = await ask("Long weekend in Queenstown for 2 adults in August, about $2,500", "pq-queenstown-weekend");
    expect(reply.mode).toBe("bank");
    expect(reply.questionId).toBe("pq-queenstown-weekend");
    expect(reply.days.length).toBe(4);
  });

  it("answers a starter typed word for word, ignoring case and punctuation", async () => {
    const reply = await ask("what are the VISA rules for the usa");
    expect(reply).toMatchObject({ mode: "bank", questionId: "pq-usa-visa" });
  });

  it("[TC-171] matches typed rules questions to the right entry, always with an official source", async () => {
    const japan = await ask("Do I need a visa for Japan?");
    expect(japan.questionId).toBe("pq-visa-general");
    expect(japan.days).toEqual([]);
    expect(japan.sources.every((s) => s.url.startsWith("https://"))).toBe(true);
    expect((await ask("my passport expires soon, how long does it need to be valid")).questionId).toBe("pq-passport-validity");
  });

  it("[TC-170] never puts a dollar amount in a bank answer", () => {
    for (const q of listPlanQuestions()) {
      expect(`${q.text} ${q.estimate} ${q.days.map((d) => d.plan).join(" ")}`).not.toMatch(/\$\s?\d/);
    }
  });

  it("[TC-057] says so, and offers bank questions, when it can't draft and nothing matches", async () => {
    const reply = await ask("Something completely different about llamas");
    expect(reply.mode).toBe("sample");
    expect(reply.days).toEqual([]);
    expect(reply.suggestions?.length).toBeGreaterThan(0);
  });

  it("ignores an unknown or inactive question id", async () => {
    expect((await ask("Tell me about llamas", "pq-not-a-question")).mode).toBe("sample");
    const q = getPlanQuestion("pq-fiji-kids")!;
    updatePlanQuestion(q.id, { ...q, active: false }, null);
    expect((await ask(q.question, q.id)).questionId).not.toBe("pq-fiji-kids");
    expect(matchPlanQuestion("Fiji resort holiday with kids in the school holidays")?.id).not.toBe("pq-fiji-kids");
    updatePlanQuestion(q.id, { ...q, active: true }, null);
  });

  it("saves an advisor's new question and uses it on the next message", async () => {
    const input = planQuestionSchema.parse({
      label: "In New Zealand", question: "Weekend in Rotorua with the kids", keywords: ["rotorua", "geothermal", "luge"],
      text: "Here's an easy family weekend in Rotorua.", days: [{ day: "Day 1", plan: "Skyline luge and the Redwoods." }],
      estimate: "", sources: [], featured: false, active: true, markReviewed: true,
    });
    const { markReviewed, ...fields } = input;
    const created = createPlanQuestion(fields, markReviewed ? "u-priya" : null);
    expect(created.id).toBe("pq-weekend-in-rotorua-with-the-kids");
    expect(created.reviewedBy).toBe("Priya Sharma");
    expect((await ask("weekend in rotorua with the kids")).questionId).toBe(created.id);
    // Editing without ticking "reviewed" clears the review.
    updatePlanQuestion(created.id, { ...fields, text: "Changed." }, null);
    expect(getPlanQuestion(created.id)!.reviewedAt).toBeNull();
  });

  it("rejects non-https sources and an empty answer", () => {
    const bad = planQuestionSchema.safeParse({
      label: "Rules", question: "Is this a question?", keywords: [], text: "", days: [], estimate: "",
      sources: [{ label: "Somewhere", url: "http://example.com" }], featured: false, active: true,
    });
    expect(bad.success).toBe(false);
    const paths = bad.error!.issues.map((i) => i.path.join("."));
    expect(paths).toContain("text");
    expect(paths).toContain("sources.0.url");
  });
});

describe("site content in the database", () => {
  it("fills every content table on first start, with valid links between them", () => {
    for (const t of ["airports", "destinations", "nz_places", "featured_destinations", "featured_routes", "faq_categories", "faqs", "plan_questions"]) {
      expect(get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t}`)!.n, t).toBeGreaterThan(0);
    }
    expect(all("PRAGMA foreign_key_check")).toEqual([]);
    expect(get<{ id: number }>("SELECT MAX(id) AS id FROM schema_migrations")!.id).toBe(migrations.length);
    // Every place in Aotearoa has a location, so home page links skip the place lookup (I-01).
    expect(get<{ n: number }>("SELECT COUNT(*) AS n FROM nz_places WHERE lat IS NULL OR lon IS NULL")!.n).toBe(0);
  });

  it("finds airports by label, code or city, and returns places with their photo credits", () => {
    expect(findAirport("Sydney (SYD)")?.code).toBe("SYD");
    expect(findAirport("zqn")?.city).toBe("Queenstown");
    expect(findAirport("christchurch")?.code).toBe("CHC");
    expect(findAirport("Atlantis")).toBeUndefined();
    expect(listFeaturedRoutes()[0]).toMatchObject({ from: { code: "AKL" }, to: { code: "ZQN" } });
    expect(listNzPlaces().every((p) => p.credit.author && p.credit.license && p.tags.length > 0)).toBe(true);
  });
});

describe("places we already know (issue I-01)", () => {
  it("answers typed names from our own tables, macrons optional", async () => {
    const { findCatalogPlace } = await import("@/lib/server/repo/catalog");
    expect(findCatalogPlace("kaikoura")).toMatchObject({ name: "Kaikōura", countryCode: "NZ", kind: "Town", lat: -42.4008 });
    expect(findCatalogPlace(" Nadi ")).toMatchObject({ name: "Nadi", country: "Fiji", countryCode: "FJ", code: "NAN" });
    expect(findCatalogPlace("Los Angeles")).toMatchObject({ countryCode: "US", country: "United States" });
  });

  it("leaves unknown places, and other countries in NZ scope, to the place-search service", async () => {
    const { findCatalogPlace } = await import("@/lib/server/repo/catalog");
    expect(findCatalogPlace("Wanaka")).toBeUndefined();
    expect(findCatalogPlace("Nadi", "nz")).toBeUndefined();
    expect(findCatalogPlace("Hokitika", "nz")).toMatchObject({ code: "HKK", countryCode: "NZ" });
  });
});

// D-23: "What are the visa rules for Japan?" was answered with the USA visa answer and a US
// Department of State link, because it shares most of that question's words.
describe("an answer about one country is never given for another (D-23)", () => {
  it("reads countries from names, towns and other names for them", () => {
    expect([...countriesIn("What are the visa rules for Japan?")]).toEqual(["JP"]);
    expect([...countriesIn("A week in Tokyo and Kyoto")]).toEqual(["JP"]);
    expect([...countriesIn("Visa for America or the United States")]).toEqual(["US"]);
    expect([...countriesIn("Long weekend in Queenstown")]).toEqual(["NZ"]);
    expect(countriesIn("Rarotonga in the Cook Islands").has("CK")).toBe(true);
    expect(countriesIn("Papua New Guinea").has("GN")).toBe(false); // the longer name wins
    expect(countriesIn("Can you help us plan something?").size).toBe(0); // "us" is not the USA
  });

  it.each([
    ["What are the visa rules for Japan?", "pq-visa-general"],
    ["What are the visa rules for Canada?", "pq-visa-general"],
    ["What are the visa rules for the USA?", "pq-usa-visa"],
    ["Visa rules for America, flying from Auckland", "pq-usa-visa"],
    ["Do I need a visa?", "pq-visa-general"],
  ])("“%s” → %s", (message, id) => {
    expect(matchPlanQuestion(message)?.id).toBe(id);
  });

  it("still matches place answers when the place is named another way, or not at all", () => {
    expect(matchPlanQuestion("Two weeks in Tokyo in cherry blossom season")?.id).toBe("pq-japan-spring");
    expect(matchPlanQuestion("Long weekend in Queenstown from Wellington, 2 adults in August")?.id).toBe("pq-queenstown-weekend");
    expect(matchPlanQuestion("What are the visa rules, ESTA and waiver?")?.id).toBe("pq-usa-visa");
  });

  it("does not give a Queenstown plan to someone going to Sydney", () => {
    expect(matchPlanQuestion("Long weekend in Sydney for 2 adults in August")?.id).not.toBe("pq-queenstown-weekend");
  });

  it("never pairs a message naming a country with a bank answer about a different one", () => {
    for (const q of listPlanQuestions()) {
      const about = countriesIn(`${q.question} ${q.keywords.join(", ")}`);
      if (!about.size) continue;
      const elsewhere = ["Japan", "Canada", "Brazil", "Egypt", "Peru"].find((c) => !about.has(countriesIn(c).values().next().value!));
      const swapped = `${q.question} ${elsewhere}`.replace(/Queenstown|Gold Coast|Mumbai|USA|Rarotonga|Japan|Fiji|South Island|London and Paris/g, elsewhere!);
      expect(matchPlanQuestion(swapped)?.id, swapped).not.toBe(q.id);
    }
  });
});
