import { json, type Db } from "@/lib/db/types";
import type { Actor } from "./types";

export interface AuditEntry {
  action: string;
  targetType: string;
  targetId?: string | null;
  diff?: unknown;
  reason?: string | null;
}

/** Appends to control.audit_log. Call it inside the transaction of the change. */
export async function audit(db: Db, actor: Actor, entry: AuditEntry): Promise<void> {
  await db.query(
    `insert into control.audit_log (actor_id, actor_kind, action, target_type, target_id, diff, reason)
     values ($1::uuid, $2, $3, $4, $5, $6::jsonb, $7)`,
    [
      actor.id,
      actor.kind,
      entry.action,
      entry.targetType,
      entry.targetId ?? null,
      entry.diff === undefined ? null : json(entry.diff),
      entry.reason ?? null,
    ],
  );
}
