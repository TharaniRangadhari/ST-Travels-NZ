import { messageSchema } from "@/lib/validation";
import { sendEmail, templates } from "@/lib/server/integrations/email";
import { noStore, notFound, rateLimit, readJson, requireApiUser, route } from "@/lib/server/http";
import { addMessage, canViewTrip, getTrip, listMessages, tripContact } from "@/lib/server/repo/trips";

type Ctx = { params: Promise<{ id: string }> };

export const GET = route<Ctx>(async (_request, { params }) => {
  const user = await requireApiUser();
  const trip = getTrip((await params).id);
  if (!trip || !canViewTrip(user, trip)) throw notFound("Trip not found.");
  return Response.json({ messages: listMessages(trip.id) }, { headers: noStore });
});

// POST /api/trips/TRP-1042/messages { body } → message between the client and their advisor.
export const POST = route<Ctx>(async (request, { params }) => {
  const user = await requireApiUser();
  rateLimit(request, "write", user.id);
  const trip = getTrip((await params).id);
  if (!trip || !canViewTrip(user, trip)) throw notFound("Trip not found.");
  const { body } = await readJson(request, messageSchema);
  addMessage(trip.id, user.id, body);
  const contact = tripContact(trip.id);
  const to = user.role === "client" ? contact?.advisorEmail : contact?.email;
  if (to) await sendEmail({ to, ...templates.advisorMessage(user.name, trip.id, body) });
  return Response.json({ messages: listMessages(trip.id) }, { status: 201, headers: noStore });
});
