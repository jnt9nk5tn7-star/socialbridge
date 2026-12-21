-- Approval details the review screens show (ReviewPost, DraftApproval, TeamActivity, Member in
-- src/lib/domain.ts on feat/phase-2-plan):
--   * the author's note and a decision deadline on each approval round;
--   * decisions per network: one variant approved, another returned with a comment;
--   * manual publishing: a person posts it and confirms it here ("Čeká na potvrzení");
--   * caption versions ("Verze 2") and a team activity feed;
--   * people: job title in the workspace, grammatical gender and Czech name forms, avatar tone.

-- People ------------------------------------------------------------------------------------------

alter table public.profiles
  add column feminine boolean,
  -- {"firstName": "Klára", "firstNameGenitive": "Kláry", "firstNameDative": "Kláře", "nameAccusative": "Kláru Veselou"}
  add column name_forms jsonb not null default '{}' check (jsonb_typeof(name_forms) = 'object'),
  add column avatar_tone text;

alter table public.workspace_members
  -- "Vedoucí marketingu", "Schvalovatel značky Sever"
  add column job_title text check (job_title is null or char_length(job_title) <= 80);

-- Approval rounds ---------------------------------------------------------------------------------

alter table public.post_approvals
  add column request_note text,
  add column decide_by timestamptz;

create table public.post_approval_variants (
  approval_id uuid not null references public.post_approvals (id) on delete cascade,
  variant_id uuid not null references public.post_variants (id) on delete cascade,
  decision public.approval_decision not null,
  comment text,
  primary key (approval_id, variant_id),
  check (decision = 'approved' or coalesce(btrim(comment), '') <> '')
);

alter table public.post_approval_variants enable row level security;
create policy "post_approval_variants: members read" on public.post_approval_variants
  for select to authenticated
  using (exists (
    select 1 from public.post_approvals a join public.posts p on p.id = a.post_id
    where a.id = approval_id and public.is_workspace_member(p.workspace_id)
  ));

-- Manual publishing -------------------------------------------------------------------------------

alter table public.post_variants
  add column manual boolean not null default false,
  -- who posts a manual variant by hand (defaults to the post's author)
  add column owner_id uuid references auth.users (id) on delete set null;

alter table public.publications
  add column manual boolean not null default false,
  add column confirmed_by uuid references auth.users (id) on delete set null;

-- Caption versions --------------------------------------------------------------------------------

create table public.post_variant_revisions (
  variant_id uuid not null references public.post_variants (id) on delete cascade,
  version integer not null,
  caption text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (variant_id, version)
);

alter table public.post_variant_revisions enable row level security;
create policy "post_variant_revisions: members read" on public.post_variant_revisions
  for select to authenticated
  using (exists (
    select 1 from public.post_variants v join public.posts p on p.id = v.post_id
    where v.id = variant_id and public.is_workspace_member(p.workspace_id)
  ));

create function public.post_variants_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.caption is distinct from old.caption then
    insert into public.post_variant_revisions (variant_id, version, caption, created_by)
    select new.id, coalesce(max(version), 0) + 1, new.caption, (select auth.uid())
    from public.post_variant_revisions where variant_id = new.id;
  end if;
  return new;
end;
$$;

create trigger post_variants_revision after insert or update of caption on public.post_variants
  for each row execute function public.post_variants_revision();

-- Activity feed -----------------------------------------------------------------------------------

create table public.activity_events (
  id bigint generated always as identity primary key,
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  post_id uuid references public.posts (id) on delete cascade,
  variant_id uuid references public.post_variants (id) on delete set null,
  actor_id uuid references auth.users (id) on delete set null,
  -- submitted, approved, changes_requested, scheduled, unscheduled, commented, published (whole post),
  -- variant_published, publish_failed, awaiting_manual, confirmed
  kind text not null,
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index activity_events_workspace_idx on public.activity_events (workspace_id, created_at desc);
create index activity_events_post_idx on public.activity_events (post_id, created_at desc);

alter table public.activity_events enable row level security;
create policy "activity_events: members read" on public.activity_events
  for select to authenticated using (public.is_workspace_member(workspace_id));

create function public.log_activity(p_post uuid, p_kind text, p_data jsonb default '{}', p_variant uuid default null)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.activity_events (workspace_id, post_id, variant_id, actor_id, kind, data)
  select p.workspace_id, p.id, p_variant, (select auth.uid()), p_kind, coalesce(p_data, '{}')
  from public.posts p where p.id = p_post;
$$;

revoke execute on function public.log_activity(uuid, text, jsonb, uuid) from public, anon, authenticated;

-- State changes are logged where they happen: one trigger covers every workflow function.
create function public.posts_log_state()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.state is distinct from old.state then
    perform public.log_activity(new.id, case new.state
      when 'pending_approval' then 'submitted'
      when 'changes_requested' then 'changes_requested'
      when 'scheduled' then case when old.state = 'pending_approval' then 'approved' else 'scheduled' end
      when 'draft' then case when old.state = 'pending_approval' then 'approved' else 'unscheduled' end
      when 'published' then 'published'
      when 'awaiting_confirmation' then 'awaiting_manual'
    end, jsonb_build_object('from', old.state, 'to', new.state));
  end if;
  return new;
end;
$$;

create trigger posts_log_state after update of state on public.posts
  for each row execute function public.posts_log_state();

create function public.post_comments_log()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.log_activity(new.post_id, 'commented', jsonb_build_object('comment_id', new.id));
  return new;
end;
$$;

create trigger post_comments_log after insert on public.post_comments
  for each row execute function public.post_comments_log();

-- Workflow ----------------------------------------------------------------------------------------

-- Submit with a note for the approver and a deadline (the old one-argument call still works).
create function public.submit_post_for_approval(target_post uuid, note text, decide_by timestamptz default null)
returns public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.posts;
begin
  p := public.submit_post_for_approval(target_post);
  update public.post_approvals a
  set request_note = nullif(btrim(note), ''), decide_by = submit_post_for_approval.decide_by
  where a.post_id = target_post and a.decided_at is null;
  return p;
end;
$$;

-- Decide network by network: [{"variant_id": "…", "decision": "approved" | "changes_requested", "comment": "…"}].
-- Every variant needs a decision. One returned variant returns the post.
create function public.decide_post_approval_by_network(target_post uuid, decisions jsonb, comment text default null)
returns public.posts
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.posts;
  round_id uuid;
  any_returned boolean;
  missing integer;
begin
  select a.id into round_id from public.post_approvals a where a.post_id = target_post and a.decided_at is null;
  if round_id is null then
    raise exception 'the post is not waiting for approval' using errcode = '22023';
  end if;
  select count(*) into missing
  from public.post_variants v
  where v.post_id = target_post
    and not exists (select 1 from jsonb_array_elements(decisions) d where (d ->> 'variant_id')::uuid = v.id);
  if missing > 0 then
    raise exception 'decide every network (% left)', missing using errcode = '22023';
  end if;

  select bool_or(d ->> 'decision' = 'changes_requested') into any_returned from jsonb_array_elements(decisions) d;

  -- checks permissions and moves the post
  p := public.decide_post_approval(
    target_post,
    case when any_returned then 'changes_requested'::public.approval_decision else 'approved'::public.approval_decision end,
    coalesce(nullif(btrim(comment), ''), case when any_returned then (
      select string_agg(d ->> 'comment', E'\n') from jsonb_array_elements(decisions) d
      where d ->> 'decision' = 'changes_requested'
    ) end)
  );

  insert into public.post_approval_variants (approval_id, variant_id, decision, comment)
  select round_id, v.id, (d ->> 'decision')::public.approval_decision, nullif(btrim(d ->> 'comment'), '')
  from jsonb_array_elements(decisions) d
  join public.post_variants v on v.id = (d ->> 'variant_id')::uuid and v.post_id = target_post;
  return p;
end;
$$;

-- Manual variants are queued like the others but marked manual; the worker never publishes them.
create or replace function public.enqueue_post_publications(target_post uuid)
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
  insert into public.publications (workspace_id, post_id, variant_id, social_account_id, network, scheduled_at, next_attempt_at, manual)
  select p.workspace_id, p.id, v.id, v.social_account_id, v.network,
         coalesce(v.scheduled_at, p.scheduled_at), coalesce(v.scheduled_at, p.scheduled_at), v.manual
  from public.post_variants v
  where v.post_id = p.id
  on conflict (variant_id) where status not in ('failed', 'canceled') do nothing;
  get diagnostics created = row_count;
  return created;
end;
$$;

revoke execute on function public.enqueue_post_publications(uuid) from public;

-- Due manual publications wait for the person to post them and confirm.
create function public.worker_due_manual_publications()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  pub record;
  n integer := 0;
begin
  for pub in
    update public.publications
    set status = 'awaiting_confirmation', next_attempt_at = 'infinity'
    where manual and status = 'queued' and next_attempt_at <= now()
    returning id, post_id, variant_id
  loop
    perform public.log_activity(pub.post_id, 'awaiting_manual', '{}', pub.variant_id);
    perform public.refresh_post_state(pub.post_id);
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- The worker leaves manual publications alone.
create or replace function public.worker_claim_publications(p_worker text, p_limit integer default 10, p_stale interval default interval '15 minutes')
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
      and not pub.manual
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

-- The person who posted it by hand confirms, optionally with the link.
create function public.confirm_manual_publication(target_publication uuid, permalink text default null)
returns public.publications
language plpgsql
security definer
set search_path = ''
as $$
declare
  pub public.publications;
begin
  select * into pub from public.publications where id = target_publication for update;
  if pub.id is null or not public.can_edit_content(pub.workspace_id) then
    raise exception 'publication not found or not yours to confirm' using errcode = '42501';
  end if;
  if not pub.manual or pub.status not in ('queued', 'awaiting_confirmation') then
    raise exception 'only manual publications waiting for confirmation can be confirmed' using errcode = '22023';
  end if;
  update public.publications
  set status = 'published', published_at = now(), confirmed_by = (select auth.uid()),
      permalink = coalesce(confirm_manual_publication.permalink, publications.permalink)
  where id = pub.id
  returning * into pub;
  perform public.log_activity(pub.post_id, 'confirmed', '{}', pub.variant_id);
  perform public.refresh_post_state(pub.post_id);
  return pub;
end;
$$;

-- Worker outcomes in the feed.
create or replace function public.worker_complete_publication(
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
  perform public.log_activity(pub.post_id, 'variant_published', jsonb_build_object('network', pub.network, 'permalink', p_permalink), pub.variant_id);
  perform public.refresh_post_state(pub.post_id);
end;
$$;

-- Final failures in the feed.
create or replace function public.worker_fail_publication(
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
  if next_status = 'failed' then
    perform public.log_activity(pub.post_id, 'publish_failed', jsonb_build_object('network', pub.network, 'error', p_error), pub.variant_id);
  end if;
  return next_status;
end;
$$;

do $$
declare
  fn text;
begin
  foreach fn in array array[
    'public.worker_due_manual_publications()',
    'public.worker_claim_publications(text, integer, interval)',
    'public.worker_complete_publication(uuid, text, text, timestamptz)',
    'public.worker_fail_publication(uuid, text, boolean, boolean, integer)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', fn);
    execute format('grant execute on function %s to service_role', fn);
  end loop;
end;
$$;
