import { enquirySchema } from "@/lib/validation";
import { getCurrentUser } from "@/lib/server/auth/session";
import { sendEmail, templates } from "@/lib/server/integrations/email";
import { ApiError, noStore, rateLimit, readJson, requireApiAdvisor, route } from "@/lib/server/http";
import { audit } from "@/lib/server/repo/audit";
import { createEnquiry, listEnquiries } from "@/lib/server/repo/enquiries";
import { todayNZ } from "@/lib/quote-link";

// POST /api/enquiries → a quote request from the public form. Returns { id }.
export const POST = route(async (request) => {
  rateLimit(request, "enquiry");
  const input = await readJson(request, enquirySchema);
  // Date rules that depend on today's date in New Zealand, so they can't live in the shared schema.
  const today = todayNZ();
  const fields: Record<string, string> = {};
  if (input.depart < today) fields.depart = "The departure date is in the past.";
  input.travellers.forEach((t, i) => {
    if (t.passportExpiry && t.passportExpiry < today) fields[`travellers.${i}.passportExpiry`] = "This passport has expired. A new passport is needed before travel.";
    if (t.dob && t.dob > today) fields[`travellers.${i}.dob`] = "The date of birth is in the future.";
  });
  if (Object.keys(fields).length) throw new ApiError(422, "Please check the highlighted fields.", fields);
  const user = await getCurrentUser();
  const id = createEnquiry(input, user?.role === "client" ? user.id : null);
  audit(user ?? "System", `New enquiry ${id} (${input.source})`, "enquiry", id);
  await sendEmail({ to: input.contact.email, ...templates.enquiryReceived(input.contact.name.split(" ")[0], id, input.destination) });
  return Response.json({ id }, { status: 201, headers: noStore });
});

// GET /api/enquiries?status=new|quoting|quoted|closed|open → advisor inbox.
export const GET = route(async (request) => {
  await requireApiAdvisor();
  const status = new URL(request.url).searchParams.get("status");
  const allowed = ["new", "quoting", "quoted", "closed", "open"] as const;
  const filter = allowed.find((s) => s === status);
  return Response.json({ enquiries: listEnquiries({ status: filter }) }, { headers: noStore });
});
