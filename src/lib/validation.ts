// Input rules shared by the browser forms and the API, so both check exactly the same things.
import { z } from "zod";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date.");
const trimmed = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email({ error: "Check your email address." })).pipe(z.string().max(200));

export const passwordSchema = z
  .string()
  .min(10, { error: "Use at least 10 characters." })
  .max(200)
  .regex(/[a-zA-Z]/, { error: "Include at least one letter." })
  .regex(/[0-9]/, { error: "Include at least one number." });

export const signupSchema = z.object({
  name: trimmed(100).min(2, { error: "Add your name." }),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { error: "Add your password." }).max(200),
});

export const enquiryTravellerSchema = z.object({
  givenNames: trimmed(100).min(1, { error: "Add names exactly as on the passport." }),
  surname: trimmed(100).min(1, { error: "Add names exactly as on the passport." }),
  dob: isoDate.optional().or(z.literal("")),
  passportExpiry: isoDate.optional().or(z.literal("")),
  matchesPassport: z.literal(true, { error: "Confirm the names match the passport exactly." }),
});

export const enquirySchema = z
  .object({
    destination: trimmed(120).min(1, { error: "Where would you like to go?" }),
    depart: isoDate,
    ret: isoDate,
    budget: z.number().int().min(0).max(10_000_000).nullable(),
    notes: trimmed(2000),
    contact: z.object({
      name: trimmed(100).min(1, { error: "Add your name." }),
      email: emailSchema,
      phone: trimmed(30).regex(/^[0-9 +()-]*$/, { error: "Use numbers, spaces and + only." }),
    }),
    travellers: z.array(enquiryTravellerSchema).min(1).max(12),
    source: z.enum(["Enquiry form", "AI planner hand-off", "Flight search"]).default("Enquiry form"),
  })
  .refine((v) => v.ret >= v.depart, { path: ["ret"], error: "Return date is before the departure date." });

export type EnquiryInput = z.input<typeof enquirySchema>;

export const draftDecisionSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  body: trimmed(10_000).min(1),
});

export const quoteOptionSchema = z.object({
  label: trimmed(80).min(1, { error: "Give every option a label." }),
  airline: trimmed(80).min(1, { error: "Add the airline or supplier." }),
  // Every quote has at least one adult, so an adult price of zero is a mistake.
  perAdult: z.number().gt(0, { error: "Add the price per adult." }).max(100_000),
  perChild: z.number().min(0).max(100_000),
  terms: trimmed(1000).min(1, { error: "Add the change and cancellation terms." }),
  source: trimmed(200).min(1, { error: "Add where you checked this price." }),
});

export const quoteSchema = z.object({
  enquiryId: z.string().regex(/^ENQ-\d+$/),
  title: trimmed(120).min(1),
  adults: z.number().int().min(1).max(12),
  children: z.number().int().min(0).max(12),
  intro: trimmed(4000),
  depositPercent: z.number().int().min(0).max(100).default(20),
  options: z.array(quoteOptionSchema).min(1).max(4),
});

export const depositSchema = z.object({
  optionId: z.string().min(1).max(40),
  acceptTerms: z.literal(true, { error: "Read and accept the terms first." }),
  /** Test mode only: lets the demo show a declined card. */
  testOutcome: z.enum(["success", "declined"]).default("success"),
  idempotencyKey: z.string().min(8).max(80),
});

export const messageSchema = z.object({ body: trimmed(2000).min(1, { error: "Write a message first." }) });

export const enquiryUpdateSchema = z.object({
  status: z.enum(["new", "quoting", "quoted", "closed"]).optional(),
  assignToMe: z.boolean().optional(),
});

export const faqUpdateSchema = z.object({
  question: trimmed(200).min(5),
  answer: trimmed(2000).min(10),
  keywords: z.array(trimmed(40).min(1)).max(20),
  links: z.array(z.object({ label: trimmed(80).min(1), href: trimmed(300).min(1), external: z.boolean().optional() })).max(5),
  markReviewed: z.boolean().default(false),
});

export const planMessageSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: trimmed(4000).min(1) }))
    .min(1)
    .max(20)
    .refine((m) => m[m.length - 1].role === "user", "The last message must be from the traveller."),
  /** Set when the traveller picked a question from the bank rather than typing. */
  questionId: z.string().regex(/^pq-[a-z0-9-]{1,60}$/).optional(),
});

/** A trip planner question bank entry, as an advisor saves it. */
export const planQuestionSchema = z.object({
  label: trimmed(40).min(2, { error: "Add a short label, e.g. Family holiday." }),
  question: trimmed(200).min(5, { error: "Write the question as a traveller would ask it." }),
  keywords: z.array(trimmed(40).min(1)).max(20),
  text: trimmed(1000).min(10, { error: "Write the answer." }),
  days: z.array(z.object({ day: trimmed(20).min(1), plan: trimmed(300).min(1) })).max(14),
  estimate: trimmed(300),
  // Official sources only, over HTTPS: the planner never states rules as fact, it links them.
  sources: z.array(z.object({ label: trimmed(80).min(1), url: z.url({ protocol: /^https$/, error: "Use a full https:// link." }).max(300) })).max(5),
  featured: z.boolean(),
  active: z.boolean(),
  markReviewed: z.boolean().default(false),
});
export type PlanQuestionForm = z.input<typeof planQuestionSchema>;

/** Turns zod issues into { field: message } using the first message per field. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    out[key] ??= issue.message;
  }
  return out;
}
