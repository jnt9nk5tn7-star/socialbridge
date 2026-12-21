import { describe, expect, it } from "vitest";
import { planAlerts, healthColor } from "./alerts";
import { computeMetrics, snapshotSchema } from "./metrics";
import { canAdminTransition, statusAfterClientMessage } from "./tickets";
import { backoffSeconds } from "./jobs/engine";
import type { AlertRule } from "./types";

const now = new Date("2026-12-19T12:00:00Z");

describe("computeMetrics", () => {
  it("only reports health and version without a snapshot", () => {
    expect(
      computeMetrics({ snapshot: null, limits: {}, consecutiveHealthFailures: 1, appVersion: "1.0", targetVersion: "1.1", now }),
    ).toEqual({ health_consecutive_failures: 1, version_lag: 1 });
  });

  it("accepts timestamps the way Postgres prints them in jsonb", () => {
    const s = snapshotSchema.parse({
      connections: [{ network: "instagram", profile_id: "1", token_expires_at: "2026-12-20T10:00:00.123456+00:00" }],
    });
    const m = computeMetrics({ snapshot: s, limits: {}, consecutiveHealthFailures: 0, appVersion: null, targetVersion: null, now });
    expect(m.tokens_expiring_7d).toBe(1);
    expect(m.analytics_stale_48h).toBe(1);
    expect(m.publish_error_rate_24h).toBe(0);
  });
});

describe("planAlerts", () => {
  const rule = (over: Partial<AlertRule>): AlertRule => ({
    id: "r1",
    key: "k",
    metric: "m",
    comparator: ">",
    threshold: 0,
    severity: "warning",
    enabled: true,
    description: "d",
    ...over,
  });

  it("ignores disabled rules and metrics it did not get", () => {
    const plan = planAlerts([rule({ enabled: false }), rule({ id: "r2", metric: "missing" })], { m: 5 }, []);
    expect(plan).toEqual({ open: [], update: [], resolve: [] });
  });

  it("colours by the worst unresolved alert, info stays green", () => {
    expect(healthColor([{ severity: "info" }], true)).toBe("green");
    expect(healthColor([{ severity: "info" }, { severity: "warning" }], true)).toBe("orange");
    expect(healthColor([], false)).toBe("unknown");
  });
});

describe("ticket workflow", () => {
  it("only reopens a closed ticket by hand", () => {
    expect(canAdminTransition("closed", "in_progress")).toBe(true);
    expect(canAdminTransition("closed", "resolved")).toBe(false);
    expect(statusAfterClientMessage("closed")).toBe("rejected");
    expect(statusAfterClientMessage("waiting_on_client")).toBe("in_progress");
  });
});

describe("backoff", () => {
  it("doubles from 30 s and stops at 30 min", () => {
    expect([1, 2, 3, 10].map(backoffSeconds)).toEqual([30, 60, 120, 1800]);
  });
});
