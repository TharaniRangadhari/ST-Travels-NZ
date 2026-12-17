import "server-only";
import { z } from "zod";
import type { PlanReply } from "@/lib/plan-types";
import { getPlanQuestion, listPlanSuggestions, matchPlanQuestion } from "../repo/plan-questions";
import { AiUnavailable, structured } from "./claude";

export type { PlanReply };

// The trip planner: turns a traveller's description into a draft day-by-day plan.
// Replies are ideas only. They are labelled "AI draft" on the page, and an advisor
// confirms prices, availability and rules before anything is quoted or booked.

export const planReplySchema = z.object({
  text: z.string().describe("A short, friendly reply in New Zealand English, 1-3 sentences."),
  days: z.array(z.object({ day: z.string().describe('e.g. "Day 1" or "Day 2–4"'), plan: z.string() })).describe("Day-by-day outline. Empty when the question isn't a trip request."),
  estimate: z.string().describe("One sentence on whether the budget looks workable, always saying an advisor will check real prices. Empty if no budget was given."),
  sources: z.array(z.object({ label: z.string(), url: z.string() })).describe("Official government or airline pages for any visa, entry, health or baggage topic. Empty otherwise."),
});


// Kept stable (no dates or ids) so it can be cached by the API.
const SYSTEM = `You are the trip-planning assistant for ST Travels NZ, a travel agency in Aotearoa New Zealand. Travellers describe a trip and you draft a short day-by-day plan that an ST advisor will turn into a real quote.

Rules you must follow:
- Never state a price, fare, fee or exchange rate as fact. You may say whether a budget "may be workable" and must say an advisor will check real prices.
- Never state visa, entry, passport-validity, vaccination or health rules as fact. Say they depend on the passport and change often, and link the official source: SafeTravel (https://www.safetravel.govt.nz), the destination government's official site, or the NZ Ministry of Health. Do not invent URLs; use only well-known official homepages.
- Never promise availability, and never say anything is booked.
- Do not ask for or repeat passport numbers, card numbers or dates of birth.
- Use New Zealand English, NZD, dd/mm/yyyy dates and correct macrons (Māori place names such as Rotorua, Taupō, Whakatāne).
- Keep plans realistic: allow travel time, rest days for families, and seasonal notes (school holidays, ski season, weather).
- If the message is not about travel, reply briefly and steer back to trip planning with an empty day list.
- Keep it short: at most 10 day entries, each under 30 words.`;

type Message = { role: "user" | "assistant"; content: string };

const fromBank = (q: NonNullable<ReturnType<typeof getPlanQuestion>>): PlanReply => ({
  text: q.text, days: q.days, estimate: q.estimate, sources: q.sources, mode: "bank", questionId: q.id,
});

/**
 * Answers the traveller's latest message:
 * 1. A question picked from the bank (by id, or typed word for word) gets its stored answer.
 * 2. Otherwise Claude drafts a plan.
 * 3. If AI is off or unavailable, the closest bank question answers; failing that, the reply
 *    says so and offers the questions it can answer.
 */
export async function planReply(messages: Message[], questionId?: string): Promise<PlanReply> {
  const latest = messages[messages.length - 1].content;
  const picked = questionId ? getPlanQuestion(questionId, { activeOnly: true }) : undefined;
  const exact = picked ?? matchExact(latest);
  if (exact) return fromBank(exact);

  try {
    const reply = await structured({ system: SYSTEM, messages, schema: planReplySchema, maxTokens: 4000, effort: "low" });
    return { ...reply, sources: reply.sources.filter((s) => /^https:\/\//.test(s.url)), mode: "ai" };
  } catch (e) {
    if (!(e instanceof AiUnavailable)) throw e;
    const close = matchPlanQuestion(latest);
    if (close) return fromBank(close);
    return {
      text: "I can't draft a new plan right now, but I can answer the questions below, or an ST advisor can plan this trip with you.",
      days: [],
      estimate: "",
      sources: [],
      mode: "sample",
      suggestions: listPlanSuggestions(),
    };
  }
}

const normalise = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function matchExact(message: string) {
  const m = normalise(message);
  const hit = listPlanSuggestions(100).find((q) => normalise(q.question) === m);
  return hit && getPlanQuestion(hit.id, { activeOnly: true });
}
