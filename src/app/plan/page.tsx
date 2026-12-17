import { connection } from "next/server";
import { listPlanStarters } from "@/lib/server/repo/plan-questions";
import { PlanChat } from "./PlanChat";

// The trip planner. Its starter questions come from the question bank in the database,
// so the page renders per request instead of at build time.
export default async function PlannerPage() {
  await connection();
  return <PlanChat starters={listPlanStarters()} />;
}
