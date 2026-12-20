/** Runs SQL in an instance's database: the shared project or a dedicated one. */
export interface SqlExecutor {
  query<T = Record<string, unknown>>(text: string, params?: readonly unknown[]): Promise<T[]>;
}

/** Supabase Auth admin operations in an instance's project. */
export interface AuthAdmin {
  /** Sends an invitation e-mail and returns the new user's id. */
  inviteUser(email: string, redirectTo: string): Promise<string>;
}

/** Where an instance's workspace lives. */
export interface TenantTarget {
  sql: SqlExecutor;
  auth: AuthAdmin;
  /** Public URL of the app serving this instance. */
  appUrl: string;
}

export type SupabaseProjectStatus =
  | "ACTIVE_HEALTHY"
  | "ACTIVE_UNHEALTHY"
  | "COMING_UP"
  | "INIT_FAILED"
  | "INACTIVE"
  | "RESTORING"
  | "PAUSING"
  | "RESIZING"
  | (string & {});

export interface SupabaseManagement {
  findProjectByName(name: string): Promise<{ ref: string } | null>;
  createProject(input: { name: string; dbPass: string; region: string }): Promise<{ ref: string }>;
  getProjectStatus(ref: string): Promise<SupabaseProjectStatus>;
  deleteProject(ref: string): Promise<void>;
  listAppliedMigrations(ref: string): Promise<string[]>;
  applyMigration(ref: string, name: string, query: string): Promise<void>;
  getApiKeys(ref: string): Promise<{ anon: string; serviceRole: string }>;
  runQuery<T>(ref: string, query: string, parameters?: readonly unknown[]): Promise<T[]>;
}

/** Secrets of dedicated deployments (Supabase Vault in production). */
export interface SecretStore {
  get(name: string): Promise<string | null>;
  put(name: string, value: string, description?: string): Promise<void>;
  deleteByPrefix(prefix: string): Promise<void>;
}

export interface Migration {
  /** File name without extension, e.g. 20261219180000_workspaces */
  name: string;
  sql: string;
}

/** SQL migrations of the Social Bridge app, in the order they apply. */
export interface MigrationSource {
  list(): Promise<Migration[]>;
}

export interface Notifier {
  notify(message: string): Promise<void>;
}

export interface HealthProbe {
  /** GET <url>, expects JSON { status, version }. Never throws. */
  check(url: string): Promise<{ ok: boolean; latencyMs: number; version: string | null; error: string | null }>;
}

/** The job could not run because something is not set up; retrying will not help. */
export class PermanentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PermanentError";
  }
}
