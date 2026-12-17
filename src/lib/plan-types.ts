// Shared by the trip planner page, its API and the advisor's question bank editor.

export interface PlanDay { day: string; plan: string }
export interface PlanSource { label: string; url: string }

/** A starter question shown on the planner ("Try one of these"). */
export interface PlanStarter { id: string; label: string; question: string }

/**
 * A planner reply. mode says where it came from:
 * - "bank": the question bank (written or checked by an advisor)
 * - "ai": drafted by Claude
 * - "sample": AI is off and no bank answer fits; `suggestions` lists questions it can answer
 */
export interface PlanReply {
  text: string;
  days: PlanDay[];
  estimate: string;
  sources: PlanSource[];
  mode: "bank" | "ai" | "sample";
  questionId?: string;
  suggestions?: PlanStarter[];
}

/** A question bank entry as the advisor edits it. */
export interface PlanQuestion extends PlanStarter {
  keywords: string[];
  text: string;
  days: PlanDay[];
  estimate: string;
  sources: PlanSource[];
  featured: boolean;
  active: boolean;
  reviewedBy: string | null;
  reviewedAt: string | null;
  updatedAt: string;
}
