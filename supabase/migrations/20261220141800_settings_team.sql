-- Settings screens on real data (N01–N14, S01–S20):
--   * members' profile scope and the new roles' permissions,
--   * invitations sent by e-mail (Supabase Auth invite) and accepted on sign-in,
--   * pausing publishing and "results only" access of a connected profile,
--   * brand profile, publishing rules and personal notification settings.

-- ---------------------------------------------------------------------------
-- Roles
-- ---------------------------------------------------------------------------

-- "Publikující" prepares content like an author.
create or replace function public.can_edit_content(target_workspace uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.has_workspace_role(target_workspace, array['owner', 'admin', 'editor', 'publisher']::public.workspace_role[]);
$$;

-- Profiles a member works with ("Rozsah přístupu"); empty = all profiles of the workspace.
alter table public.workspace_members
  add column networks public.social_network[] not null default '{}';

-- The team with e-mail addresses (auth.users is not readable through the API).
create function public.workspace_team(target_workspace uuid)
returns table (
  user_id uuid,
  full_name text,
  email text,
  avatar_tone text,
  role public.workspace_role,
  networks public.social_network[],
  suspended_at timestamptz,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, coalesce(p.full_name, ''), u.email::text, p.avatar_tone, m.role, m.networks, m.suspended_at, m.created_at
  from public.workspace_members m
  join auth.users u on u.id = m.user_id
  left join public.profiles p on p.id = m.user_id
  where m.workspace_id = target_workspace
    and public.is_workspace_member(target_workspace)
  order by (m.role = 'owner') desc, m.created_at;
$$;

-- Owners and admins change the role, profiles and access of others; nobody changes an owner or themselves.
create function public.update_workspace_member(
  target_workspace uuid,
  target_user uuid,
  new_role public.workspace_role default null,
  new_networks public.social_network[] default null,
  suspend boolean default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  member_role public.workspace_role;
begin
  if not public.has_workspace_role(target_workspace, array['owner', 'admin']::public.workspace_role[]) then
    raise exception 'only owners and admins manage the team' using errcode = '42501';
  end if;
  if target_user = (select auth.uid()) then
    raise exception 'you cannot change your own access' using errcode = '42501';
  end if;
  select m.role into member_role from public.workspace_members m
  where m.workspace_id = target_workspace and m.user_id = target_user;
  if member_role is null then
    raise exception 'member not found' using errcode = 'P0002';
  end if;
  if member_role = 'owner' or new_role = 'owner' then
    raise exception 'the owner cannot be changed here' using errcode = '42501';
  end if;
  update public.workspace_members m
  set role = coalesce(new_role, m.role),
      networks = coalesce(new_networks, m.networks),
      suspended_at = case when suspend is null then m.suspended_at when suspend then coalesce(m.suspended_at, now()) else null end
  where m.workspace_id = target_workspace and m.user_id = target_user;
end;
$$;

-- ---------------------------------------------------------------------------
-- Invitations
-- ---------------------------------------------------------------------------

create type public.invitation_status as enum ('pending', 'accepted', 'canceled');

create table public.workspace_invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  full_name text not null default '' check (char_length(full_name) <= 120),
  role public.workspace_role not null default 'editor' check (role <> 'owner'),
  networks public.social_network[] not null default '{}',
  status public.invitation_status not null default 'pending',
  invited_by uuid references auth.users (id) on delete set null,
  -- the auth user Supabase created for the invitation (null when the address already had an account)
  invited_user_id uuid references auth.users (id) on delete set null,
  sent_at timestamptz not null default now(),
  send_count integer not null default 1,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index workspace_invitations_pending_idx
  on public.workspace_invitations (workspace_id, lower(email)) where status = 'pending';
create index workspace_invitations_email_idx on public.workspace_invitations (lower(email)) where status = 'pending';

alter table public.workspace_invitations enable row level security;

create policy "invitations: members read" on public.workspace_invitations
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "invitations: owners and admins manage" on public.workspace_invitations
  for all to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

-- Turns the pending invitations of one auth user into memberships.
create function public.accept_invitations_of(target_user uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  user_email text;
  accepted integer := 0;
  inv record;
begin
  select lower(u.email) into user_email from auth.users u where u.id = target_user;
  if user_email is null then
    return 0;
  end if;
  for inv in
    select * from public.workspace_invitations i
    where i.status = 'pending' and lower(i.email) = user_email
    for update
  loop
    insert into public.workspace_members (workspace_id, user_id, role, networks)
    values (inv.workspace_id, target_user, inv.role, inv.networks)
    on conflict (workspace_id, user_id) do nothing;
    update public.workspace_invitations set status = 'accepted', accepted_at = now() where id = inv.id;
    if inv.full_name <> '' then
      update public.profiles set full_name = inv.full_name where id = target_user and full_name = '';
    end if;
    accepted := accepted + 1;
  end loop;
  return accepted;
end;
$$;

revoke execute on function public.accept_invitations_of(uuid) from public, anon, authenticated;

-- The signed-in user accepts invitations sent to their address (invite link, or the next sign-in).
create function public.accept_my_invitations()
returns integer
language sql
security definer
set search_path = ''
as $$
  select public.accept_invitations_of((select auth.uid()));
$$;

-- Every sign-in accepts invitations to the user's address, also for people who already had an account.
create function public.handle_user_sign_in()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.last_sign_in_at is distinct from old.last_sign_in_at and new.last_sign_in_at is not null then
    perform public.accept_invitations_of(new.id);
  end if;
  return new;
end;
$$;

create trigger on_auth_user_signed_in
  after update of last_sign_in_at on auth.users
  for each row execute function public.handle_user_sign_in();

-- ---------------------------------------------------------------------------
-- Connected profiles: pause publishing, "results only"
-- ---------------------------------------------------------------------------

alter table public.social_accounts
  add column publishing_paused_at timestamptz,
  add column results_only boolean not null default false;

-- Owners and admins pause or resume publishing on a profile (S15, S20) and set its access (S07, S17).
create function public.set_social_account_publishing(target_account uuid, paused boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ws uuid;
  missed uuid;
begin
  select workspace_id into ws from public.social_accounts where id = target_account and status <> 'revoked';
  if ws is null or not public.has_workspace_role(ws, array['owner', 'admin']::public.workspace_role[]) then
    raise exception 'profile not found or you cannot manage profiles here' using errcode = '42501';
  end if;
  if paused then
    update public.social_accounts set publishing_paused_at = coalesce(publishing_paused_at, now()) where id = target_account;
  else
    update public.social_accounts set publishing_paused_at = null where id = target_account;
    -- Posts whose time passed during the pause are not published late: the team picks a new time.
    for missed in
      update public.publications
      set status = 'failed', last_error = 'publishing was paused at the scheduled time; pick a new time'
      where social_account_id = target_account and status = 'queued' and scheduled_at < now()
      returning post_id
    loop
      perform public.refresh_post_state(missed);
    end loop;
  end if;
end;
$$;

create function public.set_social_account_scope(target_account uuid, results_only boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ws uuid;
begin
  select workspace_id into ws from public.social_accounts where id = target_account and status <> 'revoked';
  if ws is null or not public.has_workspace_role(ws, array['owner', 'admin']::public.workspace_role[]) then
    raise exception 'profile not found or you cannot manage profiles here' using errcode = '42501';
  end if;
  update public.social_accounts a set results_only = set_social_account_scope.results_only where a.id = target_account;
end;
$$;

-- The worker claims a queued publication by moving it to "publishing". A paused or results-only
-- profile keeps its publications queued instead: the claim skips the row (the worker sees nothing).
create function public.publications_hold_paused()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'queued' and new.status = 'publishing' and exists (
    select 1 from public.social_accounts a
    where a.id = new.social_account_id and (a.publishing_paused_at is not null or a.results_only)
  ) then
    return null;
  end if;
  return new;
end;
$$;

create trigger publications_hold_paused before update of status on public.publications
  for each row execute function public.publications_hold_paused();

-- ---------------------------------------------------------------------------
-- Brand profile, publishing rules, notifications
-- ---------------------------------------------------------------------------

create table public.workspace_brand_profiles (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  address text not null default 'ty' check (address in ('ty', 'vy')),
  tone text not null default 'friendly' check (tone in ('friendly', 'factual', 'playful')),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.workspace_publishing_settings (
  workspace_id uuid primary key references public.workspaces (id) on delete cascade,
  approve_per_network boolean not null default true,
  recheck_after_edit boolean not null default true,
  confirm_manual boolean not null default true,
  suggest_time boolean not null default true,
  escalate_overdue boolean not null default false,
  approval_deadline_hours integer not null default 12 check (approval_deadline_hours in (4, 12, 24)),
  reminder_hours integer not null default 1 check (reminder_hours in (1, 4, 24)),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

-- One row per person and workspace: {"approval": {"app": true, "mail": true}, ...}
create table public.notification_settings (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  events jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create trigger workspace_brand_profiles_touch before update on public.workspace_brand_profiles
  for each row execute function public.touch_updated_at();
create trigger workspace_publishing_settings_touch before update on public.workspace_publishing_settings
  for each row execute function public.touch_updated_at();
create trigger notification_settings_touch before update on public.notification_settings
  for each row execute function public.touch_updated_at();

alter table public.workspace_brand_profiles enable row level security;
alter table public.workspace_publishing_settings enable row level security;
alter table public.notification_settings enable row level security;

create policy "brand_profiles: members read" on public.workspace_brand_profiles
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "brand_profiles: owners and admins write" on public.workspace_brand_profiles
  for all to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

create policy "publishing_settings: members read" on public.workspace_publishing_settings
  for select to authenticated using (public.is_workspace_member(workspace_id));
create policy "publishing_settings: owners and admins write" on public.workspace_publishing_settings
  for all to authenticated
  using (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]))
  with check (public.has_workspace_role(workspace_id, array['owner', 'admin']::public.workspace_role[]));

create policy "notification_settings: own row" on public.notification_settings
  for all to authenticated
  using (user_id = (select auth.uid()) and public.is_workspace_member(workspace_id))
  with check (user_id = (select auth.uid()) and public.is_workspace_member(workspace_id));
