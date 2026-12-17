import "server-only";
import type { SegmentStatus, Severity } from "@/lib/types";
import { env } from "../env";
import { alertExists, createAlert } from "../repo/workbench";
import { activeSegments } from "../repo/trips";
import { audit } from "../repo/audit";

// Flight-status adapter. The mock feed reports the status stored on each segment, so the
// demo can show alerts without a live data source. A real provider (an airline or
// aviation data API) would replace `fetchStatus` and update segments.status from it.

interface StatusReport { status: SegmentStatus; change: string | null }

async function fetchStatus(seg: { status: SegmentStatus }): Promise<StatusReport> {
  switch (env.FLIGHT_STATUS_PROVIDER) {
    case "mock":
      return { status: seg.status, change: seg.status === "On time" ? null : seg.status };
  }
}

const severityFor = (s: SegmentStatus): Severity => (s === "Cancelled" ? "high" : s === "Delayed" ? "medium" : "low");

/** Checks upcoming flights and raises an alert for each new change. Returns how many were raised. */
export async function checkFlights(): Promise<number> {
  let raised = 0;
  for (const seg of activeSegments()) {
    const report = await fetchStatus(seg);
    if (!report.change) continue;
    const flight = `${seg.flight} ${seg.route}`;
    if (alertExists(seg.tripId, flight, report.change)) continue;
    const id = createAlert({ tripId: seg.tripId, flight, change: report.change, severity: severityFor(report.status) });
    audit("System", `Raised alert ${id}: ${flight} ${report.change.toLowerCase()}`, "alert", id);
    raised++;
  }
  return raised;
}
