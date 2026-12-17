import { z } from "zod";
import { draftQuoteIntro } from "@/lib/server/ai/drafter";
import { noStore, rateLimit, readJson, requireApiAdvisor, route } from "@/lib/server/http";

const schema = z.object({
  clientName: z.string().trim().min(1).max(100),
  trip: z.string().trim().min(1).max(120),
  adults: z.number().int().min(1).max(12),
  children: z.number().int().min(0).max(12),
  options: z.array(z.object({ label: z.string().max(80), airline: z.string().max(80), terms: z.string().max(1000) })).min(1).max(4),
});

// POST /api/ai/quote-intro → a draft introduction for the quote builder. The advisor edits it before sending.
export const POST = route(async (request) => {
  const advisor = await requireApiAdvisor();
  rateLimit(request, "plan", advisor.id);
  const input = await readJson(request, schema);
  const result = await draftQuoteIntro({ ...input, clientFirstName: input.clientName.split(" ")[0], advisorFirstName: advisor.name.split(" ")[0] });
  return Response.json(result, { headers: noStore });
});
