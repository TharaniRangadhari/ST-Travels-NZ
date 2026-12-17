import { faqUpdateSchema } from "@/lib/validation";
import { noStore, notFound, readJson, requireApiAdvisor, route } from "@/lib/server/http";
import { audit } from "@/lib/server/repo/audit";
import { faqExists, updateFaq } from "@/lib/server/repo/faqs";
import { getFaq } from "@/lib/kb";

type Ctx = { params: Promise<{ id: string }> };

// PUT /api/faqs/booking-01 → an advisor edits an assistant answer. Live on the next question.
export const PUT = route<Ctx>(async (request, { params }) => {
  const advisor = await requireApiAdvisor();
  const { id } = await params;
  if (!faqExists(id)) throw notFound("Question not found.");
  const input = await readJson(request, faqUpdateSchema);
  updateFaq(id, input, input.markReviewed ? advisor.id : null);
  audit(advisor, `Edited assistant answer ${id}${input.markReviewed ? " and marked it reviewed" : ""}`, "faq", id);
  return Response.json({ faq: getFaq(id) }, { headers: noStore });
});
