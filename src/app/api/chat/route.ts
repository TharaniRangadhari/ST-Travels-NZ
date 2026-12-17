import { z } from "zod";
import { answer } from "@/lib/kb";
import { noStore, rateLimit, readJson, route } from "@/lib/server/http";

const schema = z.object({ message: z.string().trim().min(1, { error: "message must be a non-empty string" }).max(500, { error: "message must be 500 characters or fewer" }) });

// POST /api/chat  { "message": "Do I need a visa?" }  →  { answer, related, ms }
// No personal data is logged: the message itself is not stored.
export const POST = route(async (request) => {
  rateLimit(request, "chat");
  const { message } = await readJson(request, schema);
  const started = performance.now();
  const result = await answer(message);
  return Response.json({ ...result, ms: Math.round((performance.now() - started) * 100) / 100 }, { headers: noStore });
});
