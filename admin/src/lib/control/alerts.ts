import type { Alert, AlertRule, AlertSeverity, Comparator } from "./types";

export function breaches(value: number, comparator: Comparator, threshold: number): boolean {
  switch (comparator) {
    case ">":
      return value > threshold;
    case ">=":
      return value >= threshold;
    case "<":
      return value < threshold;
    case "<=":
      return value <= threshold;
  }
}

export interface AlertPlan {
  open: { rule: AlertRule; value: number }[];
  update: { alert: Alert; value: number }[];
  resolve: Alert[];
}

/**
 * Compares the instance's metrics with the rules. Opens an alert for a new
 * breach, updates the value of one still breached and resolves one whose
 * metric is back within limits. A rule whose metric is missing, or a disabled
 * rule, leaves its alert as it is.
 */
export function planAlerts(
  rules: readonly AlertRule[],
  metrics: Readonly<Record<string, number>>,
  unresolved: readonly Alert[],
): AlertPlan {
  const plan: AlertPlan = { open: [], update: [], resolve: [] };
  const byRule = new Map(unresolved.map((a) => [a.rule_id, a]));

  for (const rule of rules) {
    if (!rule.enabled) continue;
    const value = metrics[rule.metric];
    if (value === undefined || Number.isNaN(value)) continue;
    const existing = byRule.get(rule.id);
    if (breaches(value, rule.comparator, rule.threshold)) {
      if (existing) {
        if (existing.value !== value) plan.update.push({ alert: existing, value });
      } else {
        plan.open.push({ rule, value });
      }
    } else if (existing) {
      plan.resolve.push(existing);
    }
  }
  return plan;
}

export type HealthColor = "green" | "orange" | "red" | "unknown";

const RANK: Record<AlertSeverity, number> = { info: 0, warning: 1, critical: 2 };

/** Traffic light for the instance overview. Info alerts keep it green. */
export function healthColor(unresolved: readonly Pick<Alert, "severity">[], hasData: boolean): HealthColor {
  if (!hasData) return "unknown";
  const worst = unresolved.reduce((max, a) => Math.max(max, RANK[a.severity]), -1);
  if (worst >= RANK.critical) return "red";
  if (worst >= RANK.warning) return "orange";
  return "green";
}
