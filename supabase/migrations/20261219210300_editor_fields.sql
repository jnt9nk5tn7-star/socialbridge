-- Fields the post editor shows (PostDraft / PostVariant in src/lib/domain.ts on feat/phase-2-plan):
-- a brief and an assigned approver on the post; per variant its own publish time, the aspect ratio
-- and alternative captions to pick from; the genitive of a person's name for Czech UI texts.

alter table public.profiles
  add column full_name_genitive text;

alter table public.posts
  add column brief text not null default '' check (char_length(brief) <= 10000),
  add column approver_id uuid references auth.users (id) on delete set null;

alter table public.post_variants
  -- null = the post's time; otherwise this network goes out at its own time
  add column scheduled_at timestamptz,
  -- as the editor shows it, e.g. "9:16"
  add column ratio text check (ratio is null or char_length(ratio) <= 10),
  -- [{"id", "title", "text", "action"}]: other captions to choose from
  add column text_options jsonb not null default '[]' check (jsonb_typeof(text_options) = 'array'),
  add column selected_text_option text;

-- Publications go out at the variant's own time when it has one.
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
  insert into public.publications (workspace_id, post_id, variant_id, social_account_id, network, scheduled_at, next_attempt_at)
  select p.workspace_id, p.id, v.id, v.social_account_id, v.network,
         coalesce(v.scheduled_at, p.scheduled_at), coalesce(v.scheduled_at, p.scheduled_at)
  from public.post_variants v
  where v.post_id = p.id
  on conflict (variant_id) where status not in ('failed', 'canceled') do nothing;
  get diagnostics created = row_count;
  return created;
end;
$$;

revoke execute on function public.enqueue_post_publications(uuid) from public;

-- Moving the post moves the publications of variants without their own time.
create or replace function public.posts_reschedule()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.scheduled_at is distinct from old.scheduled_at and new.scheduled_at is not null then
    update public.publications pub
    set scheduled_at = new.scheduled_at, next_attempt_at = new.scheduled_at
    from public.post_variants v
    where v.id = pub.variant_id and v.scheduled_at is null
      and pub.post_id = new.id and pub.status = 'queued' and pub.attempts = 0;
  end if;
  return new;
end;
$$;

create function public.post_variants_reschedule()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  at timestamptz;
begin
  select coalesce(new.scheduled_at, p.scheduled_at) into at from public.posts p where p.id = new.post_id;
  if at is not null then
    update public.publications
    set scheduled_at = at, next_attempt_at = at
    where variant_id = new.id and status = 'queued' and attempts = 0;
  end if;
  return new;
end;
$$;

create trigger post_variants_reschedule after update of scheduled_at on public.post_variants
  for each row when (new.scheduled_at is distinct from old.scheduled_at)
  execute function public.post_variants_reschedule();
