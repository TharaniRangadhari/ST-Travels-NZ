import { getFaq, getIndexStats, groupedFaqs, searchFaqs } from "@/lib/kb";
import { notFound, route } from "@/lib/server/http";

// GET /api/faqs               → all questions grouped and sorted by category
// GET /api/faqs?id=booking-01 → one question with its answer
// GET /api/faqs?q=refund      → best matching questions
export const GET = route(async (request) => {
  const params = new URL(request.url).searchParams;
  const id = params.get("id");
  const q = params.get("q");
  if (id) {
    const faq = getFaq(id);
    if (!faq) throw notFound();
    return Response.json(faq);
  }
  if (q) {
    return Response.json({ results: searchFaqs(q.slice(0, 200), 5).map((r) => ({ id: r.faq.id, question: r.faq.question, score: Math.round(r.score * 10) / 10 })) });
  }
  return Response.json({ stats: getIndexStats(), categories: groupedFaqs() }, { headers: { "Cache-Control": "public, max-age=60" } });
});
