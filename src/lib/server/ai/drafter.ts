import "server-only";
import { z } from "zod";
import { AiUnavailable, structured } from "./claude";

// Drafts for advisors: quote introductions and disruption messages. Every draft goes into
// the approval queue or an editable box; nothing here is ever sent to a client directly.
// The model only sees trip summaries and fare labels, never passport or contact details.

const draftSchema = z.object({ body: z.string().describe("The message text, plain text with line breaks, no markdown.") });

const SYSTEM = `You write short draft messages for ST Travels NZ travel advisors to review, edit and send to clients.
- New Zealand English, warm and plain. Start with "Kia ora <first name>," and end with "Ngā mihi," and the advisor's first name.
- Only use facts given to you. Never invent prices, times, flight numbers, visa or health rules.
- Never say anything is booked or confirmed unless the input says so.
- Plain text only, under 120 words.`;

export interface QuoteIntroInput {
  clientFirstName: string;
  advisorFirstName: string;
  trip: string;
  adults: number;
  children: number;
  options: { label: string; airline: string; terms: string }[];
}

export async function draftQuoteIntro(input: QuoteIntroInput): Promise<{ body: string; mode: "ai" | "sample" }> {
  try {
    const { body } = await structured({
      system: SYSTEM,
      schema: draftSchema,
      maxTokens: 2000,
      messages: [{ role: "user", content: `Write the introduction for a quote with these fare options. Point out one useful difference between the options.\n\n${JSON.stringify(input)}` }],
    });
    return { body, mode: "ai" };
  } catch (e) {
    if (!(e instanceof AiUnavailable)) throw e;
    const n = input.options.length;
    return {
      mode: "sample",
      body: `Kia ora ${input.clientFirstName},\n\nHere ${n === 1 ? "is a fare option" : `are ${n} fare options`} for ${input.trip.toLowerCase()}. Prices are in NZD for ${input.adults} adult${input.adults === 1 ? "" : "s"}${input.children ? ` and ${input.children} child${input.children === 1 ? "" : "ren"}` : ""}. Please read the change terms under each option before choosing.\n\nNgā mihi,\n${input.advisorFirstName}`,
    };
  }
}

export interface DisruptionInput {
  clientFirstName: string;
  advisorFirstName: string;
  flight: string;
  change: string;
  departLocal: string;
}

export async function draftDisruptionMessage(input: DisruptionInput): Promise<{ body: string; mode: "ai" | "sample" }> {
  try {
    const { body } = await structured({
      system: SYSTEM,
      schema: draftSchema,
      maxTokens: 2000,
      messages: [{ role: "user", content: `Write a calm message telling the client about this flight change and that their advisor is arranging options. Do not propose specific new flights.\n\n${JSON.stringify(input)}` }],
    });
    return { body, mode: "ai" };
  } catch (e) {
    if (!(e instanceof AiUnavailable)) throw e;
    return {
      mode: "sample",
      body: `Kia ora ${input.clientFirstName},\n\nThe airline has reported a change to your flight ${input.flight} on ${input.departLocal}: ${input.change.toLowerCase()}.\n\nDon't worry, we're on it. I'm checking the options for you now and will be in touch shortly. There's no need to call the airline.\n\nNgā mihi,\n${input.advisorFirstName}`,
    };
  }
}
