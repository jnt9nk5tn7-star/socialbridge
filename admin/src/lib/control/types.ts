export const DEPLOYMENT_MODES = ["shared", "dedicated"] as const;
export type DeploymentMode = (typeof DEPLOYMENT_MODES)[number];

export const INSTANCE_STATUSES = ["provisioning", "active", "suspended", "archived", "deleted", "failed"] as const;
export type InstanceStatus = (typeof INSTANCE_STATUSES)[number];

export const JOB_TYPES = ["create", "sync", "suspend", "resume", "archive", "delete", "upgrade"] as const;
export type JobType = (typeof JOB_TYPES)[number];

export type JobStatus = "queued" | "running" | "waiting" | "succeeded" | "failed" | "cancelled";

export const ADMIN_ROLES = ["owner", "support", "viewer"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export const TICKET_TYPES = ["bug", "idea", "question"] as const;
export type TicketType = (typeof TICKET_TYPES)[number];

export const TICKET_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export type TicketPriority = (typeof TICKET_PRIORITIES)[number];

export const TICKET_STATUSES = ["new", "in_progress", "waiting_on_client", "resolved", "closed"] as const;
export type TicketStatus = (typeof TICKET_STATUSES)[number];

export type AlertSeverity = "info" | "warning" | "critical";
export type AlertStatus = "open" | "acknowledged" | "resolved";
export type Comparator = ">" | ">=" | "<" | "<=";

export interface Instance {
  id: string;
  slug: string;
  name: string;
  deployment_mode: DeploymentMode;
  status: InstanceStatus;
  plan: string;
  limits: Record<string, number>;
  feature_flags: Record<string, boolean>;
  owner_email: string;
  locale: string;
  time_zone: string;
  country_code: string;
  workspace_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Deployment {
  instance_id: string;
  region: string;
  supabase_project_ref: string | null;
  supabase_url: string | null;
  hosting_project_id: string | null;
  domain: string | null;
  health_url: string | null;
  app_version: string | null;
  schema_version: string | null;
  secrets_ref: string | null;
  last_deploy_at: string | null;
}

export interface StepState {
  status: "done" | "waiting" | "failed";
  at: string;
  output?: Record<string, unknown>;
  message?: string;
}

export interface Job {
  id: string;
  instance_id: string;
  type: JobType;
  status: JobStatus;
  params: Record<string, unknown>;
  steps: Record<string, StepState>;
  confirmations: Record<string, { by: string; at: string }>;
  attempts: number;
  max_attempts: number;
  run_after: string;
  last_error: string | null;
  created_by: string | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
}

export interface AlertRule {
  id: string;
  key: string;
  metric: string;
  comparator: Comparator;
  threshold: number;
  severity: AlertSeverity;
  enabled: boolean;
  description: string;
}

export interface Alert {
  id: string;
  instance_id: string;
  rule_id: string;
  severity: AlertSeverity;
  status: AlertStatus;
  summary: string;
  value: number | null;
  opened_at: string;
  acknowledged_by: string | null;
  acknowledged_at: string | null;
  resolved_at: string | null;
}

export interface Ticket {
  id: string;
  number: number;
  instance_id: string;
  reporter_user_id: string | null;
  reporter_email: string | null;
  reporter_name: string | null;
  type: TicketType;
  priority: TicketPriority;
  status: TicketStatus;
  assignee_id: string | null;
  title: string;
  context: Record<string, unknown>;
  alert_id: string | null;
  github_issue_url: string | null;
  created_at: string;
  updated_at: string;
  first_response_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
}

export interface TicketMessage {
  id: string;
  ticket_id: string;
  author_type: "admin" | "client" | "system";
  author_id: string | null;
  author_name: string | null;
  body: string;
  internal: boolean;
  attachments: unknown[];
  created_at: string;
}

/** Who performed an action, for the audit log. */
export type Actor =
  | { kind: "admin"; id: string; role: AdminRole }
  | { kind: "system"; id: null }
  | { kind: "instance"; id: string };
