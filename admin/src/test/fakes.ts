import type { Db } from "@/lib/db/types";
import { memorySecrets } from "@/lib/control/adapters/vault-secrets";
import type { JobDeps } from "@/lib/control/jobs/steps";
import type { MonitorDeps } from "@/lib/control/monitoring";
import type { AuthAdmin, HealthProbe, Migration, SupabaseManagement, TenantTarget } from "@/lib/control/ports";

/** Auth admin that "invites" by inserting into auth.users of the given database. */
export function fakeAuth(db: Db): AuthAdmin & { invited: string[] } {
  const invited: string[] = [];
  return {
    invited,
    async inviteUser(email) {
      invited.push(email);
      const [u] = await db.query<{ id: string }>("insert into auth.users (email) values ($1) returning id::text as id", [
        email,
      ]);
      return u.id;
    },
  };
}

export function fakeHealth(answer: { ok: boolean; version?: string | null } = { ok: true, version: "1.0.0" }) {
  const calls: string[] = [];
  const probe: HealthProbe & { calls: string[]; answer: typeof answer } = {
    calls,
    answer,
    async check(url) {
      calls.push(url);
      return {
        ok: probe.answer.ok,
        latencyMs: 12,
        version: probe.answer.version ?? null,
        error: probe.answer.ok ? null : "connect ECONNREFUSED",
      };
    },
  };
  return probe;
}

/** Management API backed by a PGlite "project" database. */
export function fakeManagement(project: Db): SupabaseManagement & {
  statuses: string[];
  applied: string[];
  created: string[];
  deleted: string[];
} {
  const state = { statuses: ["COMING_UP", "ACTIVE_HEALTHY"], applied: [] as string[], created: [] as string[], deleted: [] as string[] };
  return {

    async findProjectByName(name) {
      return state.created.includes(name) ? { ref: "abcdefghijklmnopqrst" } : null;
    },
    async createProject({ name }) {
      state.created.push(name);
      return { ref: "abcdefghijklmnopqrst" };
    },
    async getProjectStatus() {
      return state.statuses.length > 1 ? state.statuses.shift()! : state.statuses[0];
    },
    async deleteProject(ref) {
      state.deleted.push(ref);
    },
    async listAppliedMigrations() {
      return [...state.applied];
    },
    async applyMigration(_ref, name) {
      state.applied.push(name);
    },
    async getApiKeys() {
      return { anon: "anon-key", serviceRole: "service-key" };
    },
    async runQuery<T>(_ref: string, query: string, parameters: readonly unknown[] = []) {
      return project.query<T>(query, parameters);
    },
    get statuses() {
      return state.statuses;
    },
    get applied() {
      return state.applied;
    },
    get created() {
      return state.created;
    },
    get deleted() {
      return state.deleted;
    },
  };
}

export const MIGRATIONS: Migration[] = [
  { name: "20261219180000_workspaces", sql: "-- app" },
  { name: "20261219200000_control_plane", sql: "-- control" },
];

export function testDeps(opts: {
  db: Db;
  dedicatedDb?: Db;
  management?: SupabaseManagement | null;
  health?: HealthProbe;
}): JobDeps & MonitorDeps & { notices: string[]; secrets: ReturnType<typeof memorySecrets> } {
  const notices: string[] = [];
  const secrets = memorySecrets();
  const sharedTarget: TenantTarget = { sql: opts.db, auth: fakeAuth(opts.db), appUrl: "https://app.example.com" };
  const dedicatedAuth = opts.dedicatedDb ? fakeAuth(opts.dedicatedDb) : null;
  return {
    db: opts.db,
    management: opts.management ?? null,
    secrets,
    migrations: { list: async () => MIGRATIONS },
    notifier: {
      async notify(m) {
        notices.push(m);
      },
    },
    notices,
    health: opts.health ?? fakeHealth(),
    sharedTarget,
    async dedicatedTarget(deployment) {
      if (!opts.dedicatedDb || !dedicatedAuth) throw new Error("no dedicated db in this test");
      return { sql: opts.dedicatedDb, auth: dedicatedAuth, appUrl: `https://${deployment.domain}` };
    },
    randomSecret: (() => {
      let n = 0;
      return () => `secret-${++n}`;
    })(),
    hash: (v) => `hash:${v}`,
    sharedHealthUrl: "https://app.example.com/api/health",
    targetVersion: null,
    now: () => new Date(),
  };
}
