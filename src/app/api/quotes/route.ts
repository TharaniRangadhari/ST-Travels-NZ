import { quoteSchema } from "@/lib/validation";
import { env } from "@/lib/server/env";
import { sendEmail, templates } from "@/lib/server/integrations/email";
import { ApiError, noStore, readJson, requireApiAdvisor, route } from "@/lib/server/http";
import { audit } from "@/lib/server/repo/audit";
import { getEnquiry } from "@/lib/server/repo/enquiries";
import { createTripWithQuote } from "@/lib/server/repo/trips";

// POST /api/quotes → the advisor approves and sends a quote for an enquiry.
// Creates the client's trip with its fare options and emails the client a link.
export const POST = route(async (request) => {
  const advisor = await requireApiAdvisor();
  const input = await readJson(request, quoteSchema);
  const enquiry = getEnquiry(input.enquiryId);
  if (!enquiry) throw new ApiError(404, "Enquiry not found.");
  if (enquiry.status === "quoted" || enquiry.status === "closed") throw new ApiError(409, "This enquiry already has a quote.");
  if (!enquiry.userId) {
    throw new ApiError(409, "The client doesn't have an account yet. Ask them to sign up with the email on the enquiry, then send the quote.", { enquiryId: "Client has no account yet." });
  }
  const tripId = createTripWithQuote(input, { id: enquiry.id, userId: enquiry.userId, destination: enquiry.destination, departDate: enquiry.departDate, returnDate: enquiry.returnDate }, advisor);
  audit(advisor, `Approved and sent quote ${tripId} (${input.options.length} option${input.options.length === 1 ? "" : "s"})`, "trip", tripId);
  await sendEmail({ to: enquiry.contactEmail, ...templates.quoteReady(enquiry.contactName.split(" ")[0], tripId, `${env.SITE_URL}/trips/${tripId}`) });
  return Response.json({ tripId }, { status: 201, headers: noStore });
});
