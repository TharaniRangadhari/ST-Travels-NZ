import { depositSchema } from "@/lib/validation";
import { formatNZD } from "@/lib/format";
import { sendEmail, templates } from "@/lib/server/integrations/email";
import { ApiError, noStore, notFound, rateLimit, readJson, requireApiUser, route } from "@/lib/server/http";
import { charge } from "@/lib/server/integrations/payments";
import { audit } from "@/lib/server/repo/audit";
import { depositCents, findPaymentByKey, getTrip, optionTotalCents, recordPayment } from "@/lib/server/repo/trips";

type Ctx = { params: Promise<{ id: string }> };

// POST /api/trips/TRP-1042/deposit { optionId, acceptTerms, idempotencyKey, testOutcome? }
// The amount is always worked out here from the stored quote, never taken from the browser.
// The idempotency key makes a double-click or retry return the first result instead of charging twice.
export const POST = route<Ctx>(async (request, { params }) => {
  const user = await requireApiUser();
  rateLimit(request, "write", user.id);
  const trip = getTrip((await params).id);
  if (!trip || trip.userId !== user.id) throw notFound("Trip not found.");
  const input = await readJson(request, depositSchema);

  const previous = findPaymentByKey(input.idempotencyKey);
  if (previous) {
    if (previous.tripId !== trip.id) throw new ApiError(409, "That payment key was already used.");
    return Response.json({ status: previous.status, receipt: previous.id, amountCents: previous.amountCents }, { headers: noStore });
  }
  if (!trip.quote) throw new ApiError(409, "This trip has no quote to pay yet.");
  if (trip.quote.paid) throw new ApiError(409, "The deposit for this trip has already been paid.");
  if (trip.quote.heldUntil < new Date().toISOString().slice(0, 10)) throw new ApiError(409, "This quote has expired. Your advisor will send updated prices.");
  const option = trip.quote.options.find((o) => o.id === input.optionId);
  if (!option) throw new ApiError(422, "Choose one of the fare options.");

  const amountCents = depositCents(optionTotalCents(option, trip.adults, trip.children), trip.quote.depositPercent);
  const result = await charge({ amountCents, description: `Deposit ${trip.id}`, idempotencyKey: input.idempotencyKey, testOutcome: input.testOutcome });
  const receipt = recordPayment({ tripId: trip.id, optionId: option.id, amountCents, status: result.status, provider: result.provider, providerRef: result.providerRef, idempotencyKey: input.idempotencyKey });

  audit(user, `Deposit ${result.status} for ${trip.id} (${formatNZD(amountCents / 100)}, ${result.provider})`, "trip", trip.id);
  if (result.status === "succeeded") await sendEmail({ to: user.email, ...templates.depositReceived(user.name.split(" ")[0], formatNZD(amountCents / 100), receipt) });
  return Response.json({ status: result.status, receipt, amountCents }, { status: result.status === "succeeded" ? 201 : 402, headers: noStore });
});
