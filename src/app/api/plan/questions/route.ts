import { planQuestionSchema } from "@/lib/validation";
import { noStore, readJson, requireApiAdvisor, route } from "@/lib/server/http";
import { audit } from "@/lib/server/repo/audit";
import { createPlanQuestion, listPlanQuestions } from "@/lib/server/repo/plan-questions";

// GET /api/plan/questions → the whole question bank, including inactive entries (advisors only).
export const GET = route(async () => {
  await requireApiAdvisor();
  return Response.json({ questions: listPlanQuestions() }, { headers: noStore });
});

// POST /api/plan/questions → an advisor adds a question and its answer.
export const POST = route(async (request) => {
  const advisor = await requireApiAdvisor();
  const { markReviewed, ...input } = await readJson(request, planQuestionSchema);
  const question = createPlanQuestion(input, markReviewed ? advisor.id : null);
  audit(advisor, `Added planner question ${question.id}`, "plan_question", question.id);
  return Response.json({ question }, { status: 201, headers: noStore });
});
