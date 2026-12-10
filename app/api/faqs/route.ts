import type { NextRequest } from "next/server";
import { faqById, groupedFaqs, indexStats, searchFaqs } from "@/lib/kb";

// GET /api/faqs              → all questions grouped and sorted by category
// GET /api/faqs?id=booking-01 → one question with its answer
// GET /api/faqs?q=refund      → best matching questions
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  const q = request.nextUrl.searchParams.get("q");

  if (id) {
    const faq = faqById.get(id);
    return faq ? Response.json(faq) : Response.json({ error: "Not found" }, { status: 404 });
  }
  if (q) {
    return Response.json({ results: searchFaqs(q.slice(0, 200), 5).map((r) => ({ id: r.faq.id, question: r.faq.question, score: Math.round(r.score * 10) / 10 })) });
  }
  return Response.json(
    { stats: indexStats, categories: groupedFaqs() },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
