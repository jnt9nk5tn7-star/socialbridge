import { one, type Db } from "@/lib/db/types";
import { audit } from "./audit";
import { createTicket, getTicket } from "./ticket-store";
import type { Actor, Alert, AlertRule, AlertStatus, Comparator, Ticket } from "./types";

const ALERT_COLUMNS = `a.id::text as id, a.instance_id::text as instance_id, a.rule_id::text as rule_id, a.severity, a.status,
  a.summary, a.value, a.opened_at, a.acknowledged_by::text as acknowledged_by, a.acknowledged_at, a.resolved_at`;

export async function listAlerts(
  db: Db,
  f: { status?: AlertStatus[]; instanceId?: string },
): Promise<(Alert & { rule_key: string; instance_name: string; instance_slug: string })[]> {
  return db.query(
    `select ${ALERT_COLUMNS}, r.key as rule_key, i.name as instance_name, i.slug as instance_slug
       from control.alerts a
       join control.alert_rules r on r.id = a.rule_id
       join control.instances i on i.id = a.instance_id
      where ($1::text[] is null or a.status::text = any($1::text[]))
        and ($2::uuid is null or a.instance_id = $2::uuid)
      order by array_position(array['critical','warning','info']::text[], a.severity::text), a.opened_at desc
      limit 500`,
    [f.status?.length ? f.status : null, f.instanceId ?? null],
  );
}

export async function getAlert(db: Db, id: string): Promise<Alert | null> {
  return one<Alert>(db, `select ${ALERT_COLUMNS} from control.alerts a where a.id = $1::uuid`, [id]);
}

export async function acknowledgeAlert(db: Db, actor: Actor & { kind: "admin" }, id: string): Promise<Alert | null> {
  return db.transaction(async (tx) => {
    const alert = await one<Alert>(
      tx,
      `update control.alerts a set status = 'acknowledged', acknowledged_by = $2::uuid, acknowledged_at = now()
        where a.id = $1::uuid and a.status = 'open' returning ${ALERT_COLUMNS}`,
      [id, actor.id],
    );
    if (alert) await audit(tx, actor, { action: "alert.ack", targetType: "alert", targetId: id });
    return alert;
  });
}

/** Opens a ticket for an alert, or returns the one already linked to it. */
export async function ticketFromAlert(db: Db, actor: Actor, alert: Alert, title?: string): Promise<Ticket> {
  const existing = await one<{ id: string }>(db, "select id::text as id from control.tickets where alert_id = $1::uuid", [
    alert.id,
  ]);
  if (existing) {
    return (await getTicket(db, existing.id))!;
  }
  return createTicket(db, actor, {
    instanceId: alert.instance_id,
    type: "bug",
    priority: alert.severity === "critical" ? "urgent" : alert.severity === "warning" ? "high" : "normal",
    title: title ?? alert.summary,
    body: `Založeno z upozornění: ${alert.summary} (hodnota ${alert.value ?? "?"}, otevřeno ${new Date(alert.opened_at).toISOString()}).`,
    alertId: alert.id,
  });
}

export async function listRules(db: Db): Promise<AlertRule[]> {
  return db.query<AlertRule>(
    `select id::text as id, key, metric, comparator, threshold, severity, enabled, description
       from control.alert_rules order by key`,
  );
}

export async function updateRule(
  db: Db,
  actor: Actor,
  id: string,
  patch: { threshold?: number; comparator?: Comparator; severity?: AlertRule["severity"]; enabled?: boolean; description?: string },
): Promise<AlertRule | null> {
  return db.transaction(async (tx) => {
    const rule = await one<AlertRule>(
      tx,
      `update control.alert_rules set
          threshold = coalesce($2, threshold),
          comparator = coalesce($3, comparator),
          severity = coalesce($4::control.alert_severity, severity),
          enabled = coalesce($5, enabled),
          description = coalesce($6, description)
        where id = $1::uuid
        returning id::text as id, key, metric, comparator, threshold, severity, enabled, description`,
      [id, patch.threshold ?? null, patch.comparator ?? null, patch.severity ?? null, patch.enabled ?? null, patch.description ?? null],
    );
    if (rule) await audit(tx, actor, { action: "alert_rule.update", targetType: "alert_rule", targetId: id, diff: patch });
    return rule;
  });
}
