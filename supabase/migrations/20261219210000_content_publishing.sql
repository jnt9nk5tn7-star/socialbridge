-- Content, approvals, social accounts, publishing and analytics.
-- Screens: plan and editor (01–09, 18, 25, 48–52), approvals, networks and accounts (01–20),
-- publishing (O01–O12), results. Contract with admin/: workspaces.suspended_at and
-- public.control_workspace_snapshot(uuid) (admin/docs/instance-contract.md, sections 2 and 3).
--
-- Who writes what:
--   * members of a workspace read everything in it (RLS);
--   * owners, admins and editors write content (posts, variants, media, campaigns);
--   * state changes of a post go only through the functions below (submit, decide, schedule, unschedule);
--   * social accounts, tokens, publications and metrics are written only by the server
--     (route handlers and the worker, with the service role) through the worker_* and connect_* functions.

-- ---------------------------------------------------------------------------
-- Workspaces: suspension (admin contract) and the approval setting
-- ---------------------------------------------------------------------------

alter table public.workspaces
  add column suspended_at timestamptz,
  add column requires_approval boolean not null default true;

-- A suspended workspace locks its members out: membership checks now look at the workspace too.
create or replace function public.is_workspace_member(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members m
    join public.workspaces w on w.id = m.workspace_id
    where m.workspace_id = target_workspace
      and m.user_id = (select auth.uid())
      and m.suspended_at is null
      and w.suspended_at is null
  );
$$;

create or replace function public.has_workspace_role(target_workspace uuid, roles public.workspace_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workspace_members m
    join public.workspaces w on w.id = m.workspace_id
    where m.workspace_id = target_workspace
      and m.user_id = (select auth.uid())
      and m.suspended_at is null
      and w.suspended_at is null
      and m.role = any (roles)
  );
$$;

create function public.can_edit_content(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_workspace_role(target_workspace, array['owner', 'admin', 'editor']::public.workspace_role[]);
$$;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------

-- Same values as NETWORKS and POST_STATES in src/lib/domain.ts.
create type public.social_network as enum ('instagram', 'facebook', 'linkedin', 'tiktok');
create type public.post_state as enum (
  'published', 'scheduled', 'pending_approval', 'draft', 'changes_requested', 'awaiting_confirmation'
);
-- photo, carousel, reel and video are PostFormat in src/lib/domain.ts; story, text, link and document are for
-- Instagram stories and LinkedIn/Facebook posts without a picture.
create type public.post_format as enum ('photo', 'carousel', 'reel', 'video', 'story', 'text', 'link', 'document');
create type public.media_kind as enum ('image', 'video', 'document');
-- Only business profiles are connected: Facebook pages, Instagram professional accounts,
-- LinkedIn organization pages and TikTok accounts (TikTok has no separate business object in its API).
create type public.social_account_kind as enum ('facebook_page', 'instagram_business', 'linkedin_organization', 'tiktok_account');
create type public.connection_status as enum ('active', 'needs_reauth', 'revoked', 'error');
create type public.publication_status as enum (
  'queued', 'publishing', 'processing', 'awaiting_confirmation', 'published', 'failed', 'canceled'
);
create type public.approval_decision as enum ('approved', 'changes_requested');

-- ---------------------------------------------------------------------------
-- Social accounts and their secrets
-- ---------------------------------------------------------------------------

create table public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  network public.social_network not null,
  kind public.social_account_kind not null,
  external_id text not null,
  name text not null,
  handle text,
  avatar_url text,
  -- true when connected through a test app or a mock connector (SOCIAL_CONNECTORS_MODE=sandbox)
  sandbox boolean not null default false,
  connector text not null default 'live' check (connector in ('live', 'mock')),
  status public.connection_status not null default 'active',
  scopes text[] not null default '{}',
  token_expires_at timestamptz,
  connected_by uuid references auth.users (id) on delete set null,
  connected_at timestamptz not null default now(),
  last_publish_ok_at timestamptz,
  last_publish_error_at timestamptz,
  last_analytics_sync_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, network, external_id),
  check (
    (network = 'instagram' and kind = 'instagram_business')
    or (network = 'facebook' and kind = 'facebook_page')
    or (network = 'linkedin' and kind = 'linkedin_organization')
    or (network = 'tiktok' and kind = 'tiktok_account')
  )
);

create index social_accounts_workspace_idx on public.social_accounts (workspace_id);

-- Tokens are encrypted by the server (AES-256-GCM, TOKEN_ENCRYPTION_KEY) before they get here.
-- No policies: only the service role reads or writes this table.
create table public.social_account_secrets (
  social_account_id uuid primary key references public.social_accounts (id) on delete cascade,
  access_token_enc text not null,
  refresh_token_enc text,
  refresh_expires_at timestamptz,
  updated_at timestamptz not null default now()
);

-- One row per OAuth round trip: the state parameter, the PKCE verifier and, after the callback,
-- the business profiles the user can pick from (tokens encrypted). Service role only.
create table public.oauth_states (
  state text primary key,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  network public.social_network not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  code_verifier text not null,
  redirect_to text,
  candidates jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 minutes'
);

-- ---------------------------------------------------------------------------
-- Content
-- ---------------------------------------------------------------------------

create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  color text,
  starts_on date,
  ends_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);

create index campaigns_workspace_idx on public.campaigns (workspace_id);

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  -- path in the private "media" storage bucket, always "<workspace_id>/..."
  storage_path text not null unique,
  kind public.media_kind not null,
  mime_type text not null,
  file_name text not null default '',
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  width integer,
  height integer,
  duration_ms integer,
  alt_text text not null default '',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (split_part(storage_path, '/', 1) = workspace_id::text)
);

create index media_assets_workspace_idx on public.media_assets (workspace_id, created_at desc);

-- The quarterly view shows each month's campaign with its cover picture (MonthTheme in the UI).
alter table public.campaigns add column cover_media_id uuid references public.media_assets (id) on delete set null;

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  campaign_id uuid references public.campaigns (id) on delete set null,
  title text not null default '' check (char_length(title) <= 200),
  state public.post_state not null default 'draft',
  scheduled_at timestamptz,
  published_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index posts_workspace_scheduled_idx on public.posts (workspace_id, scheduled_at);
create index posts_workspace_state_idx on public.posts (workspace_id, state);

-- One variant per connected profile: the network-specific text, format and settings.
create table public.post_variants (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  social_account_id uuid not null references public.social_accounts (id) on delete cascade,
  network public.social_network not null,
  format public.post_format not null default 'photo',
  caption text not null default '',
  first_comment text,
  link_url text,
  -- network-specific options, e.g. {"privacy_level": "SELF_ONLY"} for TikTok
  settings jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (post_id, social_account_id)
);

create index post_variants_account_idx on public.post_variants (social_account_id);

-- Media of a post. variant_id null = shared by all variants; otherwise only that variant.
create table public.post_media (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  variant_id uuid references public.post_variants (id) on delete cascade,
  media_asset_id uuid not null references public.media_assets (id) on delete restrict,
  position smallint not null default 0,
  unique nulls not distinct (post_id, variant_id, position)
);

create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid references auth.users (id) on delete set null,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index post_comments_post_idx on public.post_comments (post_id, created_at);

-- Approval rounds: one row per submission, decided once.
create table public.post_approvals (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  requested_by uuid references auth.users (id) on delete set null,
  requested_at timestamptz not null default now(),
  decided_by uuid references auth.users (id) on delete set null,
  decided_at timestamptz,
  decision public.approval_decision,
  comment text,
  check ((decision is null) = (decided_at is null))
);

create index post_approvals_post_idx on public.post_approvals (post_id, requested_at desc);
create unique index post_approvals_one_open_idx on public.post_approvals (post_id) where decided_at is null;

-- ---------------------------------------------------------------------------
-- Publishing
-- ---------------------------------------------------------------------------

create table public.publications (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  variant_id uuid not null references public.post_variants (id) on delete cascade,
  social_account_id uuid not null references public.social_accounts (id) on delete cascade,
  network public.social_network not null,
  status public.publication_status not null default 'queued',
  scheduled_at timestamptz not null,
  next_attempt_at timestamptz not null,
  attempts integer not null default 0,
  locked_by text,
  locked_at timestamptz,
  -- container / publish id while processing, the post id once published
  external_id text,
  permalink text,
  last_error text,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index publications_one_active_per_variant_idx on public.publications (variant_id)
  where status not in ('failed', 'canceled');
create index publications_due_idx on public.publications (next_attempt_at)
  where status in ('queued', 'processing', 'awaiting_confirmation');
create index publications_post_idx on public.publications (post_id);
create index publications_account_idx on public.publications (social_account_id, published_at desc);

create table public.publication_attempts (
  id bigint generated always as identity primary key,
  publication_id uuid not null references public.publications (id) on delete cascade,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  worker text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  ok boolean,
  error text,
  response jsonb
);

create index publication_attempts_workspace_idx on public.publication_attempts (workspace_id, started_at desc);
create index publication_attempts_publication_idx on public.publication_attempts (publication_id, started_at desc);

-- ---------------------------------------------------------------------------
-- Analytics: one common set of metrics plus the raw answer of the network
-- ---------------------------------------------------------------------------

create table public.post_metrics (
  publication_id uuid not null references public.publications (id) on delete cascade,
  captured_on date not null,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  social_account_id uuid not null references public.social_accounts (id) on delete cascade,
  network public.social_network not null,
  impressions bigint,
  reach bigint,
  views bigint,
  likes bigint,
  comments bigint,
  shares bigint,
  saves bigint,
  clicks bigint,
  engagement bigint generated always as (
    coalesce(likes, 0) + coalesce(comments, 0) + coalesce(shares, 0) + coalesce(saves, 0) + coalesce(clicks, 0)
  ) stored,
  raw jsonb not null default '{}',
  captured_at timestamptz not null default now(),
  primary key (publication_id, captured_on)
);

create index post_metrics_workspace_idx on public.post_metrics (workspace_id, captured_on);

create table public.account_metrics_daily (
  social_account_id uuid not null references public.social_accounts (id) on delete cascade,
  day date not null,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  network public.social_network not null,
  followers bigint,
  reach bigint,
  views bigint,
  profile_views bigint,
  raw jsonb not null default '{}',
  captured_at timestamptz not null default now(),
  primary key (social_account_id, day)
);

create index account_metrics_daily_workspace_idx on public.account_metrics_daily (workspace_id, day);

-- Latest numbers of each publication, for the results screens.
create view public.publication_latest_metrics
with (security_invoker = true)
as
  select distinct on (m.publication_id) m.*
  from public.post_metrics m
  order by m.publication_id, m.captured_on desc;

-- ---------------------------------------------------------------------------
-- Integrity triggers
-- ---------------------------------------------------------------------------

create trigger social_accounts_touch before update on public.social_accounts
  for each row execute function public.touch_updated_at();
create trigger campaigns_touch before update on public.campaigns
  for each row execute function public.touch_updated_at();
create trigger posts_touch before update on public.posts
  for each row execute function public.touch_updated_at();
create trigger post_variants_touch before update on public.post_variants
  for each row execute function public.touch_updated_at();
create trigger publications_touch before update on public.publications
  for each row execute function public.touch_updated_at();

-- A variant belongs to the same workspace as its post and takes the network of its profile.
create function public.post_variants_check()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_ws uuid;
  account_network public.social_network;
  post_ws uuid;
begin
  select workspace_id into post_ws from public.posts where id = new.post_id;
  select workspace_id, network into account_ws, account_network
  from public.social_accounts where id = new.social_account_id;
  if account_ws is null or account_ws <> post_ws then
    raise exception 'social account % is not in the workspace of post %', new.social_account_id, new.post_id
      using errcode = '23514';
  end if;
  new.network = account_network;
  return new;
end;
$$;

create trigger post_variants_check before insert or update of post_id, social_account_id on public.post_variants
  for each row execute function public.post_variants_check();

-- Media and campaigns must come from the post's own workspace.
create function public.post_media_check()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.posts p
    join public.media_assets a on a.workspace_id = p.workspace_id
    where p.id = new.post_id and a.id = new.media_asset_id
  ) then
    raise exception 'media asset % is not in the workspace of post %', new.media_asset_id, new.post_id
      using errcode = '23514';
  end if;
  if new.variant_id is not null
     and not exists (select 1 from public.post_variants v where v.id = new.variant_id and v.post_id = new.post_id) then
    raise exception 'variant % does not belong to post %', new.variant_id, new.post_id using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger post_media_check before insert or update on public.post_media
  for each row execute function public.post_media_check();

create function public.posts_check()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.campaign_id is not null
     and not exists (select 1 from public.campaigns c where c.id = new.campaign_id and c.workspace_id = new.workspace_id) then
    raise exception 'campaign % is not in workspace %', new.campaign_id, new.workspace_id using errcode = '23514';
  end if;
  if tg_op = 'UPDATE' and new.workspace_id <> old.workspace_id then
    raise exception 'a post cannot move to another workspace' using errcode = '23514';
  end if;
  -- The state and publish time move only through the workflow functions (or the service role).
  if (tg_op = 'INSERT' and new.state <> 'draft')
     or (tg_op = 'UPDATE' and (new.state <> old.state or new.published_at is distinct from old.published_at)) then
    if coalesce(current_setting('socialbridge.workflow', true), '') <> 'on'
       and (select auth.role()) in ('authenticated', 'anon') then
      raise exception 'post state changes only through submit_post_for_approval, decide_post_approval, schedule_post or unschedule_post'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger posts_check before insert or update on public.posts
  for each row execute function public.posts_check();

-- Moving a scheduled post moves its queued publications with it.
create function public.posts_reschedule()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.scheduled_at is distinct from old.scheduled_at and new.scheduled_at is not null then
    update public.publications
    set scheduled_at = new.scheduled_at, next_attempt_at = new.scheduled_at
    where post_id = new.id and status = 'queued' and attempts = 0;
  end if;
  return new;
end;
$$;

create trigger posts_reschedule after update of scheduled_at on public.posts
  for each row execute function public.posts_reschedule();

-- ---------------------------------------------------------------------------
-- Workflow: submit → decide → schedule (publications are created) → worker publishes
-- ---------------------------------------------------------------------------

create function public.enqueue_post_publications(target_post uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.posts;
  created integer;
begin
  select * into p from public.posts where id = target_post;
  insert into public.publications (workspace_id, post_id, variant_id, social_account_id, network, scheduled_at, next_attempt_at)
  select p.workspace_id, p.id, v.id, v.social_account_id, v.network, p.scheduled_at, p.scheduled_at
  from public.post_variants v
  where v.post_id = p.id
  on conflict (variant_id) where status not in ('failed', 'canceled') do nothing;
  get diagnostics created = row_count;
  return created;
end;
$$;

revoke execute on function public.enqueue_post_publications(uuid) from public;

create function public.submit_post_for_approval(target_post uuid)
returns public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.posts;
begin
  select * into p from public.posts where id = target_post for update;
  if p.id is null or not public.can_edit_content(p.workspace_id) then
    raise exception 'post not found or not editable' using errcode = '42501';
  end if;
  if p.state not in ('draft', 'changes_requested') then
    raise exception 'only drafts and posts with requested changes can be submitted (state is %)', p.state
      using errcode = '22023';
  end if;
  if not exists (select 1 from public.post_variants v where v.post_id = p.id) then
    raise exception 'the post has no network variant' using errcode = '22023';
  end if;

  insert into public.post_approvals (post_id, requested_by) values (p.id, (select auth.uid()));
  perform set_config('socialbridge.workflow', 'on', true);
  update public.posts set state = 'pending_approval' where id = p.id returning * into p;
  perform set_config('socialbridge.workflow', 'off', true);
  return p;
end;
$$;

create function public.decide_post_approval(target_post uuid, decision public.approval_decision, comment text default null)
returns public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.posts;
begin
  select * into p from public.posts where id = target_post for update;
  if p.id is null
     or not public.has_workspace_role(p.workspace_id, array['owner', 'admin', 'approver']::public.workspace_role[]) then
    raise exception 'post not found or you cannot approve in this workspace' using errcode = '42501';
  end if;
  if p.state <> 'pending_approval' then
    raise exception 'the post is not waiting for approval (state is %)', p.state using errcode = '22023';
  end if;
  if decision = 'changes_requested' and coalesce(btrim(comment), '') = '' then
    raise exception 'say what should change' using errcode = '22023';
  end if;

  update public.post_approvals
  set decided_by = (select auth.uid()), decided_at = now(), decision = decide_post_approval.decision,
      comment = decide_post_approval.comment
  where post_id = p.id and decided_at is null;

  if comment is not null and btrim(comment) <> '' then
    insert into public.post_comments (post_id, author_id, body) values (p.id, (select auth.uid()), comment);
  end if;

  perform set_config('socialbridge.workflow', 'on', true);
  if decision = 'approved' and p.scheduled_at is not null then
    update public.posts set state = 'scheduled' where id = p.id returning * into p;
    perform public.enqueue_post_publications(p.id);
  elsif decision = 'approved' then
    -- approved without a date: back to draft, ready to be scheduled without another round
    update public.posts set state = 'draft' where id = p.id returning * into p;
  else
    update public.posts set state = 'changes_requested' where id = p.id returning * into p;
  end if;
  perform set_config('socialbridge.workflow', 'off', true);
  return p;
end;
$$;

-- Schedule straight away: allowed when the workspace needs no approval, for owners and admins,
-- or when the latest approval round of the post was approved.
create function public.schedule_post(target_post uuid, at timestamptz default null)
returns public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.posts;
  ws public.workspaces;
  approved boolean;
begin
  select * into p from public.posts where id = target_post for update;
  if p.id is null or not public.can_edit_content(p.workspace_id) then
    raise exception 'post not found or not editable' using errcode = '42501';
  end if;
  if p.state not in ('draft', 'changes_requested', 'scheduled') then
    raise exception 'the post cannot be scheduled (state is %)', p.state using errcode = '22023';
  end if;
  select * into ws from public.workspaces where id = p.workspace_id;
  select a.decision = 'approved' into approved
  from public.post_approvals a where a.post_id = p.id order by a.requested_at desc limit 1;

  if p.state <> 'scheduled'
     and ws.requires_approval
     and not coalesce(approved, false)
     and not public.has_workspace_role(p.workspace_id, array['owner', 'admin']::public.workspace_role[]) then
    raise exception 'this workspace requires approval before scheduling' using errcode = '42501';
  end if;
  if coalesce(at, p.scheduled_at) is null then
    raise exception 'pick a publish time' using errcode = '22023';
  end if;
  if not exists (select 1 from public.post_variants v where v.post_id = p.id) then
    raise exception 'the post has no network variant' using errcode = '22023';
  end if;

  perform set_config('socialbridge.workflow', 'on', true);
  update public.posts set state = 'scheduled', scheduled_at = coalesce(at, p.scheduled_at)
  where id = p.id returning * into p;
  perform public.enqueue_post_publications(p.id);
  perform set_config('socialbridge.workflow', 'off', true);
  return p;
end;
$$;

create function public.unschedule_post(target_post uuid)
returns public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.posts;
begin
  select * into p from public.posts where id = target_post for update;
  if p.id is null or not public.can_edit_content(p.workspace_id) then
    raise exception 'post not found or not editable' using errcode = '42501';
  end if;
  if p.state not in ('scheduled', 'pending_approval') then
    raise exception 'only scheduled or submitted posts go back to draft (state is %)', p.state using errcode = '22023';
  end if;
  if exists (select 1 from public.publications where post_id = p.id and status in ('publishing', 'processing')) then
    raise exception 'the post is being published right now' using errcode = '55006';
  end if;

  update public.publications set status = 'canceled' where post_id = p.id and status = 'queued';
  update public.post_approvals set decided_at = now(), decided_by = (select auth.uid()),
    decision = 'changes_requested', comment = coalesce(comment, 'withdrawn')
  where post_id = p.id and decided_at is null;
  perform set_config('socialbridge.workflow', 'on', true);
  update public.posts set state = 'draft' where id = p.id returning * into p;
  perform set_config('socialbridge.workflow', 'off', true);
  return p;
end;
$$;

-- Owners and admins disconnect a profile; its queued publications stop.
create function public.disconnect_social_account(target_account uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ws uuid;
begin
  select workspace_id into ws from public.social_accounts where id = target_account;
  if ws is null or not public.has_workspace_role(ws, array['owner', 'admin']::public.workspace_role[]) then
    raise exception 'profile not found or you cannot manage profiles here' using errcode = '42501';
  end if;
  update public.social_accounts set status = 'revoked', last_error = null where id = target_account;
  delete from public.social_account_secrets where social_account_id = target_account;
  update public.publications set status = 'canceled', last_error = 'profile disconnected'
  where social_account_id = target_account and status = 'queued';
end;
$$;

-- ---------------------------------------------------------------------------
-- Server-only functions (service role): connecting profiles and the worker
-- ---------------------------------------------------------------------------

create function public.connect_social_account(
  p_workspace uuid,
  p_network public.social_network,
  p_kind public.social_account_kind,
  p_external_id text,
  p_name text,
  p_handle text,
  p_avatar_url text,
  p_sandbox boolean,
  p_connector text,
  p_scopes text[],
  p_connected_by uuid,
  p_access_token_enc text,
  p_refresh_token_enc text,
  p_token_expires_at timestamptz,
  p_refresh_expires_at timestamptz
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_id uuid;
begin
  insert into public.social_accounts as a (
    workspace_id, network, kind, external_id, name, handle, avatar_url, sandbox, connector, scopes,
    connected_by, token_expires_at
  ) values (
    p_workspace, p_network, p_kind, p_external_id, p_name, p_handle, p_avatar_url, p_sandbox, p_connector,
    coalesce(p_scopes, '{}'), p_connected_by, p_token_expires_at
  )
  on conflict (workspace_id, network, external_id) do update
  set kind = excluded.kind, name = excluded.name, handle = excluded.handle, avatar_url = excluded.avatar_url,
      sandbox = excluded.sandbox, connector = excluded.connector, scopes = excluded.scopes,
      connected_by = excluded.connected_by, connected_at = now(), token_expires_at = excluded.token_expires_at,
      status = 'active', last_error = null
  returning a.id into account_id;

  insert into public.social_account_secrets (social_account_id, access_token_enc, refresh_token_enc, refresh_expires_at)
  values (account_id, p_access_token_enc, p_refresh_token_enc, p_refresh_expires_at)
  on conflict (social_account_id) do update
  set access_token_enc = excluded.access_token_enc, refresh_token_enc = excluded.refresh_token_enc,
      refresh_expires_at = excluded.refresh_expires_at, updated_at = now();
  return account_id;
end;
$$;

create function public.worker_account_payload(p_account uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', a.id, 'workspace_id', a.workspace_id, 'network', a.network, 'kind', a.kind,
    'external_id', a.external_id, 'name', a.name, 'handle', a.handle, 'sandbox', a.sandbox,
    'connector', a.connector, 'status', a.status, 'token_expires_at', a.token_expires_at,
    'access_token_enc', s.access_token_enc, 'refresh_token_enc', s.refresh_token_enc,
    'refresh_expires_at', s.refresh_expires_at
  )
  from public.social_accounts a
  left join public.social_account_secrets s on s.social_account_id = a.id
  where a.id = p_account;
$$;

-- Takes up to p_limit due publications and locks them for this worker. Each item carries what the
-- connector needs: the variant, its media (variant media first, else the shared ones) and the profile
-- with its encrypted tokens. Publications left in "publishing" by a crashed worker are not retried
-- (the network may have published them): they fail with a note to check the profile by hand.
-- Publications in "processing" or "awaiting_confirmation" come back for a status check.
create function public.worker_claim_publications(p_worker text, p_limit integer default 10, p_stale interval default interval '15 minutes')
returns setof jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.publications
  set status = 'failed', locked_by = null, locked_at = null,
      last_error = 'interrupted while publishing; check the profile before publishing again'
  where status = 'publishing' and locked_at < now() - p_stale;

  return query
  with due as (
    select pub.id
    from public.publications pub
    join public.social_accounts a on a.id = pub.social_account_id
    join public.workspaces w on w.id = pub.workspace_id
    where pub.status in ('queued', 'processing', 'awaiting_confirmation')
      and pub.next_attempt_at <= now()
      and a.status = 'active'
      and w.suspended_at is null
    order by pub.next_attempt_at
    limit p_limit
    for update of pub skip locked
  ),
  claimed as (
    update public.publications pub
    set status = case when pub.status = 'queued' then 'publishing'::public.publication_status else pub.status end,
        locked_by = p_worker, locked_at = now(),
        attempts = pub.attempts + case when pub.status = 'queued' then 1 else 0 end,
        -- a status check that never comes back is repeated after the stale window
        next_attempt_at = case when pub.status = 'queued' then pub.next_attempt_at else now() + p_stale end
    from due
    where pub.id = due.id
    returning pub.*
  )
  select jsonb_build_object(
    'publication', jsonb_build_object(
      'id', c.id, 'status', c.status, 'attempts', c.attempts, 'external_id', c.external_id,
      'scheduled_at', c.scheduled_at, 'post_id', c.post_id, 'workspace_id', c.workspace_id
    ),
    'variant', jsonb_build_object(
      'id', v.id, 'network', v.network, 'format', v.format, 'caption', v.caption,
      'first_comment', v.first_comment, 'link_url', v.link_url, 'settings', v.settings
    ),
    'post', jsonb_build_object('id', p.id, 'title', p.title),
    'media', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', m.id, 'storage_path', m.storage_path, 'kind', m.kind, 'mime_type', m.mime_type,
        'alt_text', m.alt_text, 'width', m.width, 'height', m.height, 'duration_ms', m.duration_ms
      ) order by pm.position)
      from public.post_media pm
      join public.media_assets m on m.id = pm.media_asset_id
      where pm.post_id = c.post_id
        and (
          pm.variant_id = c.variant_id
          or (pm.variant_id is null
              and not exists (select 1 from public.post_media x where x.variant_id = c.variant_id))
        )
    ), '[]'::jsonb),
    'account', public.worker_account_payload(c.social_account_id)
  )
  from claimed c
  join public.post_variants v on v.id = c.variant_id
  join public.posts p on p.id = c.post_id;
end;
$$;

create function public.worker_begin_attempt(p_publication uuid, p_worker text)
returns bigint
language sql
security definer
set search_path = ''
as $$
  insert into public.publication_attempts (publication_id, workspace_id, worker)
  select id, workspace_id, p_worker from public.publications where id = p_publication
  returning id;
$$;

create function public.worker_end_attempt(p_attempt bigint, p_ok boolean, p_error text, p_response jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.publication_attempts
  set finished_at = now(), ok = p_ok, error = p_error, response = p_response
  where id = p_attempt;
$$;

-- Recomputes the post's state from its publications: all published → published,
-- the rest waiting for the user in the network's app → awaiting_confirmation.
create function public.refresh_post_state(target_post uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  total integer;
  done integer;
  waiting integer;
  last_published timestamptz;
begin
  select count(*) filter (where status <> 'canceled'),
         count(*) filter (where status = 'published'),
         count(*) filter (where status = 'awaiting_confirmation'),
         max(published_at)
  into total, done, waiting, last_published
  from public.publications where post_id = target_post;

  perform set_config('socialbridge.workflow', 'on', true);
  if total > 0 and done = total then
    update public.posts set state = 'published', published_at = last_published
    where id = target_post and state <> 'published';
  elsif total > 0 and waiting > 0 and done + waiting = total then
    update public.posts set state = 'awaiting_confirmation'
    where id = target_post and state <> 'awaiting_confirmation';
  end if;
  perform set_config('socialbridge.workflow', 'off', true);
end;
$$;

create function public.worker_complete_publication(
  p_publication uuid, p_external_id text, p_permalink text, p_published_at timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pub public.publications;
begin
  update public.publications
  set status = 'published', external_id = p_external_id, permalink = p_permalink,
      published_at = coalesce(p_published_at, now()), locked_by = null, locked_at = null, last_error = null
  where id = p_publication
  returning * into pub;
  update public.social_accounts set last_publish_ok_at = now(), last_error = null where id = pub.social_account_id;
  perform public.refresh_post_state(pub.post_id);
end;
$$;

-- The network accepted the post but it is not out yet: still processing (checked again later),
-- or waiting in the user's app (TikTok inbox) for them to confirm.
create function public.worker_defer_publication(
  p_publication uuid, p_status public.publication_status, p_external_id text, p_check_after_seconds integer default 60
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pub public.publications;
begin
  if p_status not in ('processing', 'awaiting_confirmation') then
    raise exception 'defer takes processing or awaiting_confirmation, not %', p_status;
  end if;
  update public.publications
  set status = p_status, external_id = coalesce(p_external_id, external_id), locked_by = null, locked_at = null,
      next_attempt_at = now() + make_interval(secs => greatest(p_check_after_seconds, 5))
  where id = p_publication
  returning * into pub;
  perform public.refresh_post_state(pub.post_id);
end;
$$;

-- A failed try. Retryable errors back off (1, 2, 4, 8 minutes … at most an hour) until p_max_attempts;
-- an expired login marks the profile for renewal and keeps the publication queued without using up an attempt.
create function public.worker_fail_publication(
  p_publication uuid, p_error text, p_retryable boolean, p_needs_reauth boolean default false,
  p_max_attempts integer default 5
)
returns public.publication_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  pub public.publications;
  next_status public.publication_status;
begin
  select * into pub from public.publications where id = p_publication for update;

  if p_needs_reauth then
    update public.social_accounts set status = 'needs_reauth', last_error = p_error, last_publish_error_at = now()
    where id = pub.social_account_id;
    next_status = 'queued';
    update public.publications
    set status = next_status, attempts = greatest(attempts - 1, 0), last_error = p_error,
        locked_by = null, locked_at = null, next_attempt_at = now()
    where id = p_publication;
    return next_status;
  end if;

  next_status = case when p_retryable and pub.attempts < p_max_attempts then 'queued' else 'failed' end;
  update public.publications
  set status = next_status, last_error = p_error, locked_by = null, locked_at = null,
      next_attempt_at = now() + least(interval '1 minute' * power(2, greatest(pub.attempts - 1, 0)), interval '1 hour')
  where id = p_publication;
  update public.social_accounts set last_publish_error_at = now(), last_error = p_error where id = pub.social_account_id;
  return next_status;
end;
$$;

create function public.worker_save_tokens(
  p_account uuid, p_access_token_enc text, p_refresh_token_enc text, p_token_expires_at timestamptz,
  p_refresh_expires_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.social_account_secrets
  set access_token_enc = p_access_token_enc,
      refresh_token_enc = coalesce(p_refresh_token_enc, refresh_token_enc),
      refresh_expires_at = coalesce(p_refresh_expires_at, refresh_expires_at),
      updated_at = now()
  where social_account_id = p_account;
  update public.social_accounts set token_expires_at = p_token_expires_at where id = p_account;
end;
$$;

create function public.worker_set_account_status(p_account uuid, p_status public.connection_status, p_error text)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.social_accounts set status = p_status, last_error = p_error where id = p_account;
$$;

-- Active profiles whose token runs out within p_within (and that can be renewed without the user).
create function public.worker_accounts_to_refresh(p_within interval default interval '3 days', p_limit integer default 50)
returns setof jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.worker_account_payload(a.id)
  from public.social_accounts a
  join public.workspaces w on w.id = a.workspace_id
  where a.status = 'active' and w.suspended_at is null
    and a.token_expires_at is not null and a.token_expires_at < now() + p_within
  order by a.token_expires_at
  limit p_limit;
$$;

-- Profiles whose analytics are older than p_every, with their publications of the last p_days days.
create function public.worker_accounts_due_for_metrics(
  p_every interval default interval '6 hours', p_days integer default 30, p_limit integer default 20
)
returns setof jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.worker_account_payload(a.id) || jsonb_build_object(
    'publications', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'external_id', p.external_id, 'published_at', p.published_at)
                       order by p.published_at desc)
      from public.publications p
      where p.social_account_id = a.id and p.status = 'published' and p.external_id is not null
        and p.published_at > now() - make_interval(days => p_days)
    ), '[]'::jsonb)
  )
  from public.social_accounts a
  join public.workspaces w on w.id = a.workspace_id
  where a.status = 'active' and w.suspended_at is null
    and (a.last_analytics_sync_at is null or a.last_analytics_sync_at < now() - p_every)
  order by a.last_analytics_sync_at nulls first
  limit p_limit;
$$;

-- Stores one import: {"posts": [{"publication_id", "impressions", "reach", ..., "raw"}],
-- "account": {"day", "followers", "reach", "views", "profile_views", "raw"}}. Same day = overwrite.
create function public.worker_store_metrics(p_account uuid, p_payload jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  a public.social_accounts;
  stored integer := 0;
  item jsonb;
  today date := (now() at time zone 'utc')::date;
begin
  select * into a from public.social_accounts where id = p_account;

  for item in select * from jsonb_array_elements(coalesce(p_payload -> 'posts', '[]'::jsonb)) loop
    insert into public.post_metrics (
      publication_id, captured_on, workspace_id, social_account_id, network,
      impressions, reach, views, likes, comments, shares, saves, clicks, raw
    )
    select pub.id, today, a.workspace_id, a.id, a.network,
      (item ->> 'impressions')::bigint, (item ->> 'reach')::bigint, (item ->> 'views')::bigint,
      (item ->> 'likes')::bigint, (item ->> 'comments')::bigint, (item ->> 'shares')::bigint,
      (item ->> 'saves')::bigint, (item ->> 'clicks')::bigint, coalesce(item -> 'raw', '{}'::jsonb)
    from public.publications pub
    where pub.id = (item ->> 'publication_id')::uuid and pub.social_account_id = a.id
    on conflict (publication_id, captured_on) do update
    set impressions = excluded.impressions, reach = excluded.reach, views = excluded.views,
        likes = excluded.likes, comments = excluded.comments, shares = excluded.shares,
        saves = excluded.saves, clicks = excluded.clicks, raw = excluded.raw, captured_at = now();
    if found then stored := stored + 1; end if;
  end loop;

  if p_payload ? 'account' and jsonb_typeof(p_payload -> 'account') = 'object' then
    item := p_payload -> 'account';
    insert into public.account_metrics_daily (
      social_account_id, day, workspace_id, network, followers, reach, views, profile_views, raw
    ) values (
      a.id, coalesce((item ->> 'day')::date, today), a.workspace_id, a.network,
      (item ->> 'followers')::bigint, (item ->> 'reach')::bigint, (item ->> 'views')::bigint,
      (item ->> 'profile_views')::bigint, coalesce(item -> 'raw', '{}'::jsonb)
    )
    on conflict (social_account_id, day) do update
    set followers = excluded.followers, reach = excluded.reach, views = excluded.views,
        profile_views = excluded.profile_views, raw = excluded.raw, captured_at = now();
  end if;

  update public.social_accounts set last_analytics_sync_at = now() where id = a.id;
  return stored;
end;
$$;

-- Monitoring summary for the admin (admin/docs/instance-contract.md, section 3).
create function public.control_workspace_snapshot(workspace_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'usage', jsonb_build_object(
      'users', (select count(*) from public.workspace_members m where m.workspace_id = w.id and m.suspended_at is null),
      'active_users_7d', (
        select count(distinct u.id) from public.workspace_members m
        join auth.users u on u.id = m.user_id
        where m.workspace_id = w.id and m.suspended_at is null
          and u.last_sign_in_at > now() - interval '7 days'
      ),
      'connected_profiles', (select count(*) from public.social_accounts a where a.workspace_id = w.id and a.status <> 'revoked'),
      'posts_scheduled', (select count(*) from public.posts p where p.workspace_id = w.id and p.state = 'scheduled'),
      'storage_bytes', (select coalesce(sum(size_bytes), 0) from public.media_assets m where m.workspace_id = w.id)
    ),
    'publishing', jsonb_build_object(
      'overdue', (
        select count(*) from public.publications p
        where p.workspace_id = w.id and p.status in ('queued', 'publishing', 'processing')
          and p.scheduled_at < now() - interval '10 minutes'
      ),
      'attempts_24h', (
        select count(*) from public.publication_attempts t
        where t.workspace_id = w.id and t.started_at > now() - interval '24 hours'
      ),
      'failures_24h', (
        select count(*) from public.publication_attempts t
        where t.workspace_id = w.id and t.started_at > now() - interval '24 hours' and t.ok = false
      )
    ),
    'connections', coalesce((
      select jsonb_agg(jsonb_build_object(
        'network', a.network, 'profile_id', a.external_id, 'profile_name', coalesce(a.handle, a.name),
        'status', a.status, 'sandbox', a.sandbox,
        'token_expires_at', a.token_expires_at, 'last_publish_ok_at', a.last_publish_ok_at,
        'last_publish_error_at', a.last_publish_error_at, 'last_analytics_sync_at', a.last_analytics_sync_at,
        'last_error', a.last_error
      ) order by a.network, a.name)
      from public.social_accounts a where a.workspace_id = w.id and a.status <> 'revoked'
    ), '[]'::jsonb)
  )
  from public.workspaces w
  where w.id = control_workspace_snapshot.workspace_id;
$$;

-- Server-only functions: nobody but the service role may call them.
do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.connect_social_account(uuid, public.social_network, public.social_account_kind, text, text, text, text, boolean, text, text[], uuid, text, text, timestamptz, timestamptz)',
    'public.worker_account_payload(uuid)',
    'public.worker_claim_publications(text, integer, interval)',
    'public.worker_begin_attempt(uuid, text)',
    'public.worker_end_attempt(bigint, boolean, text, jsonb)',
    'public.refresh_post_state(uuid)',
    'public.worker_complete_publication(uuid, text, text, timestamptz)',
    'public.worker_defer_publication(uuid, public.publication_status, text, integer)',
    'public.worker_fail_publication(uuid, text, boolean, boolean, integer)',
    'public.worker_save_tokens(uuid, text, text, timestamptz, timestamptz)',
    'public.worker_set_account_status(uuid, public.connection_status, text)',
    'public.worker_accounts_to_refresh(interval, integer)',
    'public.worker_accounts_due_for_metrics(interval, integer, integer)',
    'public.worker_store_metrics(uuid, jsonb)',
    'public.control_workspace_snapshot(uuid)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn);
    execute format('grant execute on function %s to service_role', fn);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table public.social_accounts enable row level security;
alter table public.social_account_secrets enable row level security;
alter table public.oauth_states enable row level security;
alter table public.campaigns enable row level security;
alter table public.media_assets enable row level security;
alter table public.posts enable row level security;
alter table public.post_variants enable row level security;
alter table public.post_media enable row level security;
alter table public.post_comments enable row level security;
alter table public.post_approvals enable row level security;
alter table public.publications enable row level security;
alter table public.publication_attempts enable row level security;
alter table public.post_metrics enable row level security;
alter table public.account_metrics_daily enable row level security;

-- Read-only for members (written by the server).
create policy "social_accounts: members read" on public.social_accounts
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "publications: members read" on public.publications
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "publication_attempts: members read" on public.publication_attempts
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "post_metrics: members read" on public.post_metrics
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "account_metrics_daily: members read" on public.account_metrics_daily
  for select to authenticated using (public.is_workspace_member(workspace_id));

-- Content: members read, owners/admins/editors write.
create policy "campaigns: members read" on public.campaigns
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "campaigns: editors write" on public.campaigns
  for all to authenticated
  using (public.can_edit_content(workspace_id)) with check (public.can_edit_content(workspace_id));

create policy "media_assets: members read" on public.media_assets
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "media_assets: editors write" on public.media_assets
  for all to authenticated
  using (public.can_edit_content(workspace_id)) with check (public.can_edit_content(workspace_id));

create policy "posts: members read" on public.posts
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "posts: editors insert" on public.posts
  for insert to authenticated
  with check (public.can_edit_content(workspace_id) and created_by = (select auth.uid()));
create policy "posts: editors update" on public.posts
  for update to authenticated
  using (public.can_edit_content(workspace_id)) with check (public.can_edit_content(workspace_id));
-- Published posts stay as a record of what went out.
create policy "posts: editors delete unpublished" on public.posts
  for delete to authenticated
  using (public.can_edit_content(workspace_id) and state not in ('published', 'awaiting_confirmation'));

create policy "post_variants: members read" on public.post_variants
  for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and public.is_workspace_member(p.workspace_id)));
create policy "post_variants: editors write" on public.post_variants
  for all to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and public.can_edit_content(p.workspace_id)))
  with check (exists (select 1 from public.posts p where p.id = post_id and public.can_edit_content(p.workspace_id)));

create policy "post_media: members read" on public.post_media
  for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and public.is_workspace_member(p.workspace_id)));
create policy "post_media: editors write" on public.post_media
  for all to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and public.can_edit_content(p.workspace_id)))
  with check (exists (select 1 from public.posts p where p.id = post_id and public.can_edit_content(p.workspace_id)));

-- Comments: every member, approvers included, can comment; only the author deletes.
create policy "post_comments: members read" on public.post_comments
  for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and public.is_workspace_member(p.workspace_id)));
create policy "post_comments: members write" on public.post_comments
  for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (select 1 from public.posts p where p.id = post_id and public.is_workspace_member(p.workspace_id))
  );
create policy "post_comments: authors delete" on public.post_comments
  for delete to authenticated using (author_id = (select auth.uid()));

-- Approvals: read by members, written only through the workflow functions.
create policy "post_approvals: members read" on public.post_approvals
  for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id and public.is_workspace_member(p.workspace_id)));
