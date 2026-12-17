import { draftDecisionSchema } from "@/lib/validation";
import { sendEmail, templates } from "@/lib/server/integrations/email";
import { ApiError, noStore, notFound, readJson, requireApiAdvisor, route } from "@/lib/server/http";
import { audit } from "@/lib/server/repo/audit";
import { tripContact } from "@/lib/server/repo/trips";
import { decideDraft, getDraft } from "@/lib/server/repo/workbench";

type Ctx = { params: Promise<{ id: string }> };

// PATCH /api/drafts/DR-88 { decision: "approved"|"rejected", body } → the human approval step.
// Only an approved draft is ever sent to a client, and only once.
export const PATCH = route<Ctx>(async (request, { params }) => {
  const advisor = await requireApiAdvisor();
  const { id } = await params;
  const draft = getDraft(id);
  if (!draft) throw notFound("Draft not found.");
  const { decision, body } = await readJson(request, draftDecisionSchema);
  if (!decideDraft(id, decision, body, advisor)) throw new ApiError(409, "This draft has already been decided.");

  const edited = body !== draft.originalBody;
  audit(advisor, `${decision === "approved" ? "Approved" : "Rejected"} ${draft.kind.toLowerCase()} ${id}${edited ? " (edited)" : ""}`, "draft", id);
  if (decision === "approved" && draft.kind === "Client message" && draft.tripId) {
    const contact = tripContact(draft.tripId);
    if (contact) await sendEmail({ to: contact.email, ...templates.draftApproved(body) });
  }
  return Response.json({ draft: getDraft(id) }, { headers: noStore });
});
