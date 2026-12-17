import { noStore, notFound, requireApiAdvisor, route } from "@/lib/server/http";
import { audit } from "@/lib/server/repo/audit";
import { resolveAlert } from "@/lib/server/repo/workbench";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/alerts/AL-19/resolve → mark an alert as handled.
export const POST = route<Ctx>(async (_request, { params }) => {
  const advisor = await requireApiAdvisor();
  const { id } = await params;
  if (!resolveAlert(id)) throw notFound("Alert not found.");
  audit(advisor, `Resolved alert ${id}`, "alert", id);
  return Response.json({ ok: true }, { headers: noStore });
});
