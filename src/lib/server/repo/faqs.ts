import "server-only";
import type { Category, Faq, FaqLink } from "@/lib/kb-types";
import { all, get, nowIso, run } from "../db";

// The FAQ store. The trip assistant's search index (lib/kb.ts) rebuilds itself when
// `faqVersion` changes, so an advisor's edit is live on the next question.

let version = 0;
export const faqVersion = () => version;

interface FaqRow { id: string; category: string; question: string; answer: string; keywords: string; links: string; reviewedBy: string | null; reviewedAt: string | null; updatedAt: string }

export interface StoredFaq extends Faq { reviewedBy: string | null; reviewedAt: string | null; updatedAt: string }

export function listCategories(): Category[] {
  return all<Category>("SELECT id, name, icon FROM faq_categories ORDER BY position");
}

export function listFaqs(): StoredFaq[] {
  return all<FaqRow>(
    `SELECT f.id, f.category, f.question, f.answer, f.keywords, f.links, u.name AS reviewedBy, f.reviewed_at AS reviewedAt, f.updated_at AS updatedAt
     FROM faqs f JOIN faq_categories c ON c.id = f.category LEFT JOIN users u ON u.id = f.reviewed_by
     ORDER BY c.position, f.id`,
  ).map((r) => ({ ...r, keywords: JSON.parse(r.keywords) as string[], links: JSON.parse(r.links) as FaqLink[] }));
}

export function updateFaq(id: string, patch: { question: string; answer: string; keywords: string[]; links: FaqLink[] }, reviewerId: string | null): boolean {
  const ok = run(
    // An edit clears the review unless the advisor marks it reviewed in the same save.
    "UPDATE faqs SET question = ?, answer = ?, keywords = ?, links = ?, updated_at = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?",
    patch.question, patch.answer, JSON.stringify(patch.keywords), JSON.stringify(patch.links), nowIso(), reviewerId, reviewerId ? nowIso() : null, id,
  ).changes === 1;
  if (ok) version++;
  return ok;
}

export function faqExists(id: string) {
  return !!get("SELECT 1 FROM faqs WHERE id = ?", id);
}
