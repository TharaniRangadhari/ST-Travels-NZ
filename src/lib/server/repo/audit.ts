import "server-only";
import type { AuditEntry, SessionUser } from "@/lib/types";
import { all, nowIso, run } from "../db";

export type Actor = SessionUser | "AI assistant" | "System";

/** Append-only record of who did what. Never store personal details in `action`. */
export function audit(actor: Actor, action: string, entity?: string, entityId?: string) {
  const isUser = typeof actor !== "string";
  run(
    "INSERT INTO audit_log (at, actor_id, actor_label, action, entity, entity_id) VALUES (?, ?, ?, ?, ?, ?)",
    nowIso(),
    isUser ? actor.id : null,
    isUser ? actor.name : actor,
    action,
    entity ?? null,
    entityId ?? null,
  );
}

export function recentAudit(limit = 20): AuditEntry[] {
  return all<AuditEntry>("SELECT id, at, actor_label AS who, action AS what FROM audit_log ORDER BY at DESC, id DESC LIMIT ?", limit);
}
