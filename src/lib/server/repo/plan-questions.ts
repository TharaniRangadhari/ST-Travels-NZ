import "server-only";
import { tokenize } from "@/lib/kb";
import type { PlanQuestion, PlanStarter } from "@/lib/plan-types";
import { all, get, nowIso, run } from "../db";
import { countriesIn } from "./catalog";

// The trip planner's question bank. A starter button sends its question's id, which is
// answered straight from here. Typed messages that closely match a question are answered from
// here too when AI drafting is off or unavailable.

interface Row {
  id: string; label: string; question: string; keywords: string; text: string; days: string; estimate: string; sources: string;
  featured: number; active: number; reviewedBy: string | null; reviewedAt: string | null; updatedAt: string;
}

const SELECT = `SELECT q.id, q.label, q.question, q.keywords, q.reply_text AS text, q.days, q.estimate, q.sources, q.featured, q.active,
  u.name AS reviewedBy, q.reviewed_at AS reviewedAt, q.updated_at AS updatedAt
  FROM plan_questions q LEFT JOIN users u ON u.id = q.reviewed_by`;

const toQuestion = (r: Row): PlanQuestion => ({
  ...r,
  keywords: JSON.parse(r.keywords),
  days: JSON.parse(r.days),
  sources: JSON.parse(r.sources),
  featured: r.featured === 1,
  active: r.active === 1,
});

/** Every question, for the advisor's editor. */
export function listPlanQuestions(): PlanQuestion[] {
  return all<Row>(`${SELECT} ORDER BY q.position, q.id`).map(toQuestion);
}

/** Active questions shown as buttons on the planner. */
export function listPlanStarters(): PlanStarter[] {
  return all<PlanStarter>("SELECT id, label, question FROM plan_questions WHERE active = 1 AND featured = 1 ORDER BY position");
}

/** Active questions, featured first: offered when the planner can't draft an answer. */
export function listPlanSuggestions(limit = 6): PlanStarter[] {
  return all<PlanStarter>("SELECT id, label, question FROM plan_questions WHERE active = 1 ORDER BY featured DESC, position LIMIT ?", limit);
}

export function getPlanQuestion(id: string, { activeOnly = false } = {}): PlanQuestion | undefined {
  const row = get<Row>(`${SELECT} WHERE q.id = ?${activeOnly ? " AND q.active = 1" : ""}`, id);
  return row && toQuestion(row);
}

export type PlanQuestionInput = Omit<PlanQuestion, "id" | "reviewedBy" | "reviewedAt" | "updatedAt">;

const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export function createPlanQuestion(input: PlanQuestionInput, reviewerId: string | null): PlanQuestion {
  let id = `pq-${slug(input.question) || "question"}`;
  for (let n = 2; get("SELECT 1 FROM plan_questions WHERE id = ?", id); n++) id = `pq-${slug(input.question)}-${n}`;
  const position = get<{ p: number }>("SELECT COALESCE(MAX(position), -1) + 1 AS p FROM plan_questions")!.p;
  run(
    `INSERT INTO plan_questions (id, label, question, keywords, reply_text, days, estimate, sources, featured, active, position, reviewed_by, reviewed_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, input.label, input.question, JSON.stringify(input.keywords), input.text, JSON.stringify(input.days), input.estimate,
    JSON.stringify(input.sources), input.featured ? 1 : 0, input.active ? 1 : 0, position, reviewerId, reviewerId ? nowIso() : null, nowIso(),
  );
  return getPlanQuestion(id)!;
}

/** Saves an edit. Like FAQs, an edit clears the review unless the advisor marks it reviewed in the same save. */
export function updatePlanQuestion(id: string, input: PlanQuestionInput, reviewerId: string | null): boolean {
  return run(
    `UPDATE plan_questions SET label = ?, question = ?, keywords = ?, reply_text = ?, days = ?, estimate = ?, sources = ?, featured = ?, active = ?,
       reviewed_by = ?, reviewed_at = ?, updated_at = ? WHERE id = ?`,
    input.label, input.question, JSON.stringify(input.keywords), input.text, JSON.stringify(input.days), input.estimate, JSON.stringify(input.sources),
    input.featured ? 1 : 0, input.active ? 1 : 0, reviewerId, reviewerId ? nowIso() : null, nowIso(), id,
  ).changes === 1;
}

// ---------- Matching a typed message to a question ----------

const tokenSet = (text: string) => new Set(tokenize(text));

/** The countries a message is about. Aotearoa is dropped when another country is named: it is usually where the trip starts. */
function messageCountries(message: string): Set<string> {
  const found = countriesIn(message);
  if (found.size > 1) found.delete("NZ");
  return found;
}

/**
 * The active question that best matches the traveller's message, or undefined when none is close.
 * A match needs most of the question's own words, or several of its keywords. An answer about
 * one country is never given for another (D-23): "What are the visa rules for Japan?" shares
 * most words with the USA visa question, but names a different country, so it gets the general
 * visa answer instead.
 */
export function matchPlanQuestion(message: string): PlanQuestion | undefined {
  const words = tokenSet(message);
  if (words.size === 0) return undefined;
  const asked = messageCountries(message);
  let best: { q: PlanQuestion; score: number } | undefined;
  for (const q of listPlanQuestions()) {
    if (!q.active) continue;
    if (asked.size) {
      const about = countriesIn(`${q.question} ${q.keywords.join(", ")}`);
      if (about.size && ![...about].some((c) => asked.has(c))) continue;
    }
    const own = tokenSet(q.question);
    const overlap = own.size ? [...own].filter((w) => words.has(w)).length / own.size : 0;
    const keywordHits = q.keywords.filter((k) => {
      const parts = tokenize(k);
      return parts.length > 0 && parts.every((w) => words.has(w));
    }).length;
    const close = overlap >= 0.6 || keywordHits >= 2 || (keywordHits >= 1 && overlap >= 0.3);
    if (!close) continue;
    const score = overlap + keywordHits * 0.25;
    if (!best || score > best.score) best = { q, score };
  }
  return best?.q;
}
