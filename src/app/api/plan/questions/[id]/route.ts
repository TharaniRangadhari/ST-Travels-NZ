import { planQuestionSchema } from "@/lib/validation";
import { noStore, notFound, readJson, requireApiAdvisor, route } from "@/lib/server/http";
import { audit } from "@/lib/server/repo/audit";
import { getPlanQuestion, updatePlanQuestion } from "@/lib/server/repo/plan-questions";

type Ctx = { params: Promise<{ id: string }> };

// PUT /api/plan/questions/pq-usa-visa → an advisor edits a question and its answer. Live on the next message.
export const PUT = route<Ctx>(async (request, { params }) => {
  const advisor = await requireApiAdvisor();
  const { id } = await params;
  if (!getPlanQuestion(id)) throw notFound("Question not found.");
  const { markReviewed, ...input } = await readJson(request, planQuestionSchema);
  updatePlanQuestion(id, input, markReviewed ? advisor.id : null);
  audit(advisor, `Edited planner question ${id}${markReviewed ? " and marked it reviewed" : ""}`, "plan_question", id);
  return Response.json({ question: getPlanQuestion(id) }, { headers: noStore });
});
