-- Control plane for the Social Bridge admin backend.
-- Owned by the admin app (admin/). Lives in its own schema "control", is never
-- exposed through the Data API and is reached only by the admin server over a
-- direct Postgres connection. Dedicated client projects do not get this
-- migration: the admin skips every migration whose name contains "_control_".

create schema if not exists control;

revoke all on schema control from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on schema control from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on schema control from authenticated';
  end if;
end $$;

-- Enums -----------------------------------------------------------------------

create type control.deployment_mode as enum ('shared', 'dedicated');
create type control.instance_status as enum ('provisioning', 'active', 'suspended', 'archived', 'deleted', 'failed');
create type control.job_type as enum ('create', 'sync', 'suspend', 'resume', 'archive', 'delete', 'upgrade');
create type control.job_status as enum ('queued', 'running', 'waiting', 'succeeded', 'failed', 'cancelled');
create type control.admin_role as enum ('owner', 'support', 'viewer');
create type control.ticket_type as enum ('bug', 'idea', 'question');
create type control.ticket_priority as enum ('low', 'normal', 'high', 'urgent');
create type control.ticket_status as enum ('new', 'in_progress', 'waiting_on_client', 'resolved', 'closed');
create type control.message_author as enum ('admin', 'client', 'system');
create type control.alert_severity as enum ('info', 'warning', 'critical');
create type control.alert_status as enum ('open', 'acknowledged', 'resolved');

create or replace function control.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Admin users -----------------------------------------------------------------

create table control.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role control.admin_role not null,
  display_name text,
  created_at timestamptz not null default now()
);

-- Instances -------------------------------------------------------------------

create table control.instances (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]([a-z0-9-]{0,38}[a-z0-9])?$'),
  name text not null check (length(name) between 1 and 120),
  deployment_mode control.deployment_mode not null default 'shared',
  status control.instance_status not null default 'provisioning',
  plan text not null,
  limits jsonb not null default '{}'::jsonb,
  feature_flags jsonb not null default '{}'::jsonb,
  owner_email text not null,
  locale text not null default 'cs',
  time_zone text not null default 'Europe/Prague',
  country_code char(2) not null default 'CZ',
  -- public.workspaces.id in the database the instance lives in
  workspace_id uuid,
  -- sha256 (hex) of the token a dedicated deployment uses for the intake API
  intake_token_hash text unique,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index instances_status_idx on control.instances (status);
create trigger instances_touch before update on control.instances
  for each row execute function control.touch_updated_at();

-- Only for deployment_mode = 'dedicated'
create table control.deployments (
  instance_id uuid primary key references control.instances (id) on delete cascade,
  region text not null,
  supabase_project_ref text unique,
  supabase_url text,
  hosting_project_id text,
  domain text unique,
  health_url text,
  app_version text,
  schema_version text,
  -- prefix of the secrets kept in Supabase Vault for this deployment
  secrets_ref text,
  last_deploy_at timestamptz,
  updated_at timestamptz not null default now()
);

create trigger deployments_touch before update on control.deployments
  for each row execute function control.touch_updated_at();

-- Provisioning jobs -----------------------------------------------------------

create table control.provisioning_jobs (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid not null references control.instances (id) on delete cascade,
  type control.job_type not null,
  status control.job_status not null default 'queued',
  params jsonb not null default '{}'::jsonb,
  -- { "<step>": { "status": "done" | "waiting" | "failed", "at": ..., "output": ..., "message": ... } }
  steps jsonb not null default '{}'::jsonb,
  -- steps an admin confirmed by hand, e.g. OAuth redirect URIs registered
  confirmations jsonb not null default '{}'::jsonb,
  attempts integer not null default 0,
  max_attempts integer not null default 5,
  run_after timestamptz not null default now(),
  locked_until timestamptz,
  last_error text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz
);

create index provisioning_jobs_due_idx on control.provisioning_jobs (run_after)
  where status in ('queued', 'running', 'waiting');
create index provisioning_jobs_instance_idx on control.provisioning_jobs (instance_id, created_at desc);
-- at most one unfinished job per instance
create unique index provisioning_jobs_one_active_idx on control.provisioning_jobs (instance_id)
  where status in ('queued', 'running', 'waiting');

-- Claims due jobs for a worker. A running job whose lease expired (crashed
-- worker) is picked up again.
create or replace function control.claim_jobs(p_limit integer, p_lease_seconds integer)
returns setof control.provisioning_jobs
language sql as $$
  update control.provisioning_jobs j
     set status = 'running',
         attempts = j.attempts + 1,
         locked_until = now() + make_interval(secs => p_lease_seconds),
         started_at = coalesce(j.started_at, now())
   where j.id in (
     select id
       from control.provisioning_jobs
      where (status in ('queued', 'waiting') and run_after <= now())
         or (status = 'running' and locked_until < now())
      order by run_after
      limit p_limit
      for update skip locked
   )
  returning j.*;
$$;

-- Monitoring ------------------------------------------------------------------

create table control.health_checks (
  id bigint generated always as identity primary key,
  instance_id uuid not null references control.instances (id) on delete cascade,
  checked_at timestamptz not null default now(),
  ok boolean not null,
  latency_ms integer,
  app_version text,
  error text
);

create index health_checks_instance_idx on control.health_checks (instance_id, checked_at desc);

-- Daily gauges, one value per instance, day and metric (latest sample wins)
create table control.instance_metrics (
  instance_id uuid not null references control.instances (id) on delete cascade,
  day date not null,
  metric text not null,
  value double precision not null,
  updated_at timestamptz not null default now(),
  primary key (instance_id, day, metric)
);

create table control.connection_health (
  instance_id uuid not null references control.instances (id) on delete cascade,
  network text not null,
  profile_id text not null,
  profile_name text,
  token_expires_at timestamptz,
  last_publish_ok_at timestamptz,
  last_publish_error_at timestamptz,
  last_analytics_sync_at timestamptz,
  last_error text,
  updated_at timestamptz not null default now(),
  primary key (instance_id, network, profile_id)
);

create table control.alert_rules (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  metric text not null,
  comparator text not null check (comparator in ('>', '>=', '<', '<=')),
  threshold double precision not null,
  severity control.alert_severity not null,
  enabled boolean not null default true,
  description text not null,
  updated_at timestamptz not null default now()
);

create trigger alert_rules_touch before update on control.alert_rules
  for each row execute function control.touch_updated_at();

-- Starting values only: every threshold is meant to be tuned in the admin.
insert into control.alert_rules (key, metric, comparator, threshold, severity, description) values
  ('health-failing', 'health_consecutive_failures', '>=', 2, 'critical', 'Instance neodpovídá na kontrolu dostupnosti'),
  ('publish-overdue', 'publish_overdue', '>', 0, 'warning', 'Naplánované posty neodešly po termínu'),
  ('publish-errors', 'publish_error_rate_24h', '>', 0.2, 'warning', 'Vysoký podíl chyb publikace za 24 h'),
  ('tokens-expired', 'tokens_expired', '>', 0, 'critical', 'Klient má vypršelé přihlášení k síti'),
  ('tokens-expiring', 'tokens_expiring_7d', '>', 0, 'warning', 'Přihlášení k síti vyprší do 7 dní'),
  ('analytics-stale', 'analytics_stale_48h', '>', 0, 'warning', 'Analytika se u profilu nestáhla 48 h'),
  ('limit-usage', 'limit_usage_ratio', '>=', 0.9, 'info', 'Instance se blíží limitu plánu'),
  ('inactive', 'active_users_7d', '<', 1, 'info', 'Za 7 dní se nikdo nepřihlásil'),
  ('version-lag', 'version_lag', '>', 0, 'warning', 'Dedikovaná instance běží na starší verzi');

create table control.alerts (
  id uuid primary key default gen_random_uuid(),
  instance_id uuid not null references control.instances (id) on delete cascade,
  rule_id uuid not null references control.alert_rules (id) on delete cascade,
  severity control.alert_severity not null,
  status control.alert_status not null default 'open',
  summary text not null,
  value double precision,
  opened_at timestamptz not null default now(),
  acknowledged_by uuid references auth.users (id) on delete set null,
  acknowledged_at timestamptz,
  resolved_at timestamptz
);

create unique index alerts_one_unresolved_idx on control.alerts (instance_id, rule_id)
  where status <> 'resolved';
create index alerts_status_idx on control.alerts (status, opened_at desc);

-- Feedback tickets ------------------------------------------------------------

create table control.tickets (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  instance_id uuid not null references control.instances (id) on delete cascade,
  -- user in the instance's own auth (may be another Supabase project)
  reporter_user_id uuid,
  reporter_email text,
  reporter_name text,
  type control.ticket_type not null default 'bug',
  priority control.ticket_priority not null default 'normal',
  status control.ticket_status not null default 'new',
  assignee_id uuid references control.admin_users (user_id) on delete set null,
  title text not null check (length(title) between 1 and 200),
  -- url, app version, user agent, screenshot path ...
  context jsonb not null default '{}'::jsonb,
  alert_id uuid references control.alerts (id) on delete set null,
  github_issue_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  first_response_at timestamptz,
  resolved_at timestamptz,
  closed_at timestamptz
);

create index tickets_inbox_idx on control.tickets (status, priority, created_at desc);
create index tickets_instance_idx on control.tickets (instance_id, created_at desc);
create trigger tickets_touch before update on control.tickets
  for each row execute function control.touch_updated_at();

create table control.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references control.tickets (id) on delete cascade,
  author_type control.message_author not null,
  author_id uuid,
  author_name text,
  body text not null check (length(body) between 1 and 20000),
  internal boolean not null default false,
  attachments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  check (not internal or author_type = 'admin')
);

create index ticket_messages_ticket_idx on control.ticket_messages (ticket_id, created_at);

-- Audit log (append only) -----------------------------------------------------

create table control.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid,
  actor_kind text not null check (actor_kind in ('admin', 'system', 'instance')),
  action text not null,
  target_type text not null,
  target_id text,
  diff jsonb,
  reason text,
  created_at timestamptz not null default now()
);

create index audit_log_target_idx on control.audit_log (target_type, target_id, created_at desc);

create or replace function control.audit_log_immutable() returns trigger
language plpgsql as $$
begin
  raise exception 'control.audit_log is append-only';
end $$;

create trigger audit_log_no_update before update or delete on control.audit_log
  for each row execute function control.audit_log_immutable();

-- Lock everything down: RLS on, no policies, no grants to API roles ---------

do $$
declare
  t record;
begin
  for t in select tablename from pg_tables where schemaname = 'control' loop
    execute format('alter table control.%I enable row level security', t.tablename);
    execute format('revoke all on control.%I from public', t.tablename);
    if exists (select 1 from pg_roles where rolname = 'anon') then
      execute format('revoke all on control.%I from anon', t.tablename);
    end if;
    if exists (select 1 from pg_roles where rolname = 'authenticated') then
      execute format('revoke all on control.%I from authenticated', t.tablename);
    end if;
  end loop;
end $$;
