import { answer } from "@/lib/kb";

const MAX_LENGTH = 500;

// POST /api/chat  { "message": "Do I need a visa?" }  →  { answer, related, ms }
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send JSON like { \"message\": \"...\" }" }, { status: 400 });
  }

  const message = typeof body === "object" && body !== null ? (body as { message?: unknown }).message : undefined;
  if (typeof message !== "string" || !message.trim()) {
    return Response.json({ error: "message must be a non-empty string" }, { status: 400 });
  }
  if (message.length > MAX_LENGTH) {
    return Response.json({ error: `message must be ${MAX_LENGTH} characters or fewer` }, { status: 400 });
  }

  const started = performance.now();
  const result = await answer(message.trim());
  // No personal data is logged: the message itself is not stored.
  return Response.json({ ...result, ms: Math.round((performance.now() - started) * 100) / 100 });
}
