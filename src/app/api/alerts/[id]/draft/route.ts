import { formatLocal } from "@/lib/format";
import { draftDisruptionMessage } from "@/lib/server/ai/drafter";
import { ApiError, noStore, notFound, rateLimit, requireApiAdvisor, route } from "@/lib/server/http";
import { audit } from "@/lib/server/repo/audit";
import { getTrip } from "@/lib/server/repo/trips";
import { createDraft, getAlert, linkAlertDraft } from "@/lib/server/repo/workbench";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/alerts/AL-20/draft → AI drafts a message to the client; it waits in Approvals.
export const POST = route<Ctx>(async (request, { params }) => {
  const advisor = await requireApiAdvisor();
  rateLimit(request, "plan", advisor.id);
  const alert = getAlert((await params).id);
  if (!alert) throw notFound("Alert not found.");
  if (alert.draftId) throw new ApiError(409, "A draft already exists for this alert.");
  const trip = getTrip(alert.tripId);
  if (!trip) throw notFound("Trip not found.");
  const seg = trip.segments.find((s) => alert.flight.startsWith(s.flight)) ?? trip.segments[0];
  const dep = seg ? formatLocal(seg.departUtc, seg.from.tz) : { date: "your travel date", time: "" };

  const { body, mode } = await draftDisruptionMessage({
    clientFirstName: trip.clientName.split(" ")[0],
    advisorFirstName: advisor.name.split(" ")[0],
    flight: alert.flight,
    change: alert.change,
    departLocal: `${dep.date} ${dep.time}`.trim(),
  });
  const draftId = createDraft({ kind: "Client message", tripId: trip.id, clientName: trip.clientName, reason: `${alert.flight}: ${alert.change}`, body, sources: [] });
  linkAlertDraft(alert.id, draftId);
  audit(mode === "ai" ? "AI assistant" : advisor, `Drafted client message ${draftId} for alert ${alert.id}`, "draft", draftId);
  return Response.json({ draftId }, { status: 201, headers: noStore });
});
