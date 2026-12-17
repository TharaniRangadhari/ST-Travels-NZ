import { enquiryUpdateSchema } from "@/lib/validation";
import { noStore, notFound, readJson, requireApiAdvisor, route } from "@/lib/server/http";
import { audit } from "@/lib/server/repo/audit";
import { getEnquiry, updateEnquiry } from "@/lib/server/repo/enquiries";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (_request, { params }) => {
  await requireApiAdvisor();
  const enquiry = getEnquiry((await params).id);
  if (!enquiry) throw notFound("Enquiry not found.");
  return Response.json({ enquiry }, { headers: noStore });
});

// PATCH /api/enquiries/ENQ-312 { status?, assignToMe? }
export const PATCH = route<Ctx>(async (request, { params }) => {
  const advisor = await requireApiAdvisor();
  const { id } = await params;
  if (!getEnquiry(id)) throw notFound("Enquiry not found.");
  const patch = await readJson(request, enquiryUpdateSchema);
  updateEnquiry(id, { status: patch.status, assignedTo: patch.assignToMe ? advisor.id : undefined });
  audit(advisor, `Updated enquiry ${id}${patch.status ? ` to ${patch.status}` : ""}${patch.assignToMe ? " (assigned to self)" : ""}`, "enquiry", id);
  return Response.json({ enquiry: getEnquiry(id) }, { headers: noStore });
});
