import { planMessageSchema } from "@/lib/validation";
import { planReply } from "@/lib/server/ai/planner";
import { listPlanStarters } from "@/lib/server/repo/plan-questions";
import { noStore, rateLimit, readJson, route } from "@/lib/server/http";

// GET /api/plan → the starter questions shown on the planner { starters: [{ id, label, question }] }.
export const GET = route(async () => Response.json({ starters: listPlanStarters() }, { headers: noStore }));

// POST /api/plan { messages: [{ role, content }], questionId? } → a draft plan
// { text, days, estimate, sources, mode, questionId?, suggestions? }.
// mode is "bank" for a question bank answer, "ai" when Claude drafted it, and "sample" when
// neither could answer (suggestions then lists questions the bank can answer).
export const POST = route(async (request) => {
  rateLimit(request, "plan");
  const { messages, questionId } = await readJson(request, planMessageSchema);
  return Response.json(await planReply(messages, questionId), { headers: noStore });
});
