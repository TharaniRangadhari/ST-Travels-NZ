import "server-only";
import type { Alert, Draft, DraftKind, DraftStatus, SessionUser } from "@/lib/types";
import { all, get, nextRef, nowIso, run, tx } from "../db";

// Drafts waiting for approval and disruption alerts: the advisor's work queues.

interface DraftRow extends Omit<Draft, "sources" | "edited"> { sources: string }

const DRAFT_SELECT = `
  SELECT d.id, d.kind, d.trip_id AS tripId, d.client_name AS clientName, d.reason, d.body, d.original_body AS originalBody,
         d.sources, d.status, u.name AS decidedBy, d.decided_at AS decidedAt, d.created_at AS createdAt
  FROM drafts d LEFT JOIN users u ON u.id = d.decided_by`;

const toDraft = (r: DraftRow): Draft => ({ ...r, sources: JSON.parse(r.sources), edited: r.body !== r.originalBody });

export function listDrafts(status?: DraftStatus): Draft[] {
  const rows = status
    ? all<DraftRow>(`${DRAFT_SELECT} WHERE d.status = ? ORDER BY d.created_at DESC`, status)
    : all<DraftRow>(`${DRAFT_SELECT} ORDER BY (d.status = 'pending') DESC, d.created_at DESC LIMIT 50`);
  return rows.map(toDraft);
}

export function getDraft(id: string): Draft | undefined {
  const r = get<DraftRow>(`${DRAFT_SELECT} WHERE d.id = ?`, id);
  return r && toDraft(r);
}

export function createDraft(d: { kind: DraftKind; tripId: string | null; clientName: string; reason: string; body: string; sources: Draft["sources"] }): string {
  return tx(() => {
    const id = nextRef("DR", 1);
    run(
      "INSERT INTO drafts (id, kind, trip_id, client_name, reason, body, original_body, sources, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      id, d.kind, d.tripId, d.clientName, d.reason, d.body, d.body, JSON.stringify(d.sources), nowIso(),
    );
    return id;
  });
}

/** Records the advisor's decision once; a second decision on the same draft is refused. */
export function decideDraft(id: string, decision: "approved" | "rejected", body: string, by: SessionUser): boolean {
  return run("UPDATE drafts SET status = ?, body = ?, decided_by = ?, decided_at = ? WHERE id = ? AND status = 'pending'", decision, body, by.id, nowIso(), id).changes === 1;
}

export function countPendingDrafts() {
  return get<{ n: number }>("SELECT COUNT(*) AS n FROM drafts WHERE status = 'pending'")!.n;
}

const ALERT_SELECT = `
  SELECT a.id, a.trip_id AS tripId, c.name AS clientName, a.flight, a.change, a.severity, a.detected_at AS detectedAt, a.draft_id AS draftId, a.resolved
  FROM alerts a JOIN trips t ON t.id = a.trip_id JOIN users c ON c.id = t.user_id`;

export function listOpenAlerts(): Alert[] {
  return all<Omit<Alert, "resolved"> & { resolved: number }>(`${ALERT_SELECT} WHERE a.resolved = 0 ORDER BY CASE a.severity WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END, a.detected_at DESC`)
    .map((a) => ({ ...a, resolved: !!a.resolved }));
}

export function getAlert(id: string): Alert | undefined {
  const a = get<Omit<Alert, "resolved"> & { resolved: number }>(`${ALERT_SELECT} WHERE a.id = ?`, id);
  return a && { ...a, resolved: !!a.resolved };
}

export function countOpenAlerts() {
  return get<{ n: number }>("SELECT COUNT(*) AS n FROM alerts WHERE resolved = 0")!.n;
}

export function alertExists(tripId: string, flight: string, change: string) {
  return !!get("SELECT 1 FROM alerts WHERE trip_id = ? AND flight = ? AND change = ? AND resolved = 0", tripId, flight, change);
}

export function createAlert(a: { tripId: string; flight: string; change: string; severity: Alert["severity"] }): string {
  return tx(() => {
    const id = nextRef("AL", 1);
    run("INSERT INTO alerts (id, trip_id, flight, change, severity, detected_at) VALUES (?, ?, ?, ?, ?, ?)", id, a.tripId, a.flight, a.change, a.severity, nowIso());
    return id;
  });
}

export function linkAlertDraft(alertId: string, draftId: string) {
  run("UPDATE alerts SET draft_id = ? WHERE id = ?", draftId, alertId);
}

export function resolveAlert(id: string) {
  return run("UPDATE alerts SET resolved = 1 WHERE id = ?", id).changes === 1;
}

/** Counts for the advisor navigation badges. */
export function workbenchCounts() {
  return {
    drafts: countPendingDrafts(),
    alerts: countOpenAlerts(),
    enquiries: get<{ n: number }>("SELECT COUNT(*) AS n FROM enquiries WHERE status = 'new'")!.n,
  };
}
