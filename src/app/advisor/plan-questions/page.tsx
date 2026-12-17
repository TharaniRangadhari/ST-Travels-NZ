import type { Metadata } from "next";
import { listPlanQuestions } from "@/lib/server/repo/plan-questions";
import { PlanQuestionEditor } from "./PlanQuestionEditor";

export const metadata: Metadata = { title: "Planner questions" };

export default function PlanQuestionsPage() {
  const questions = listPlanQuestions();
  const inUse = questions.filter((q) => q.active);
  const reviewed = questions.filter((q) => q.reviewedAt).length;

  return (
    <>
      <div className="relative mb-6 overflow-clip rounded-3xl bg-gradient-to-br from-violet-700 via-fuchsia-700 to-rose-600 p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-amber-300/40" aria-hidden />
        <p className="relative text-sm font-bold uppercase tracking-wide text-amber-200">Advisor workbench</p>
        <h1 className="relative text-3xl font-extrabold tracking-tight">Planner questions</h1>
        <p className="relative mt-1 max-w-2xl text-white/90">
          The trip planner&apos;s question bank: {inUse.length} questions in use, {inUse.filter((q) => q.featured).length} shown as starter buttons. {reviewed} of {questions.length} have been checked by an advisor.
        </p>
      </div>

      <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        A traveller who picks a starter button gets its answer straight from here. Typed messages that closely match a question are answered from here when AI drafting is off. Saving an edit clears its review mark unless you tick &quot;Mark as reviewed&quot;. Never add prices, visa or health rules as facts: link the official source.
      </div>

      <div className="mb-6">
        <PlanQuestionEditor />
      </div>

      <div className="space-y-3">
        {questions.map((q) => <PlanQuestionEditor key={`${q.id}-${q.updatedAt}`} question={q} />)}
      </div>
    </>
  );
}
