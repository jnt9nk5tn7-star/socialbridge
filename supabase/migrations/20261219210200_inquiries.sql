-- Inquiries from the presentation website's form (/poptavka). Anyone may submit; nobody reads them
-- through the API except the service role (admin, notifications).

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  team_size text check (team_size in ('1', '2-5', '6-15', '16+')),
  profile_count text check (profile_count in ('1-3', '4-10', '11-30', '31+')),
  contact_name text not null check (char_length(btrim(contact_name)) between 1 and 200),
  contact_email text not null check (char_length(contact_email) <= 320 and contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  organization text not null check (char_length(btrim(organization)) between 1 and 200),
  source text not null default 'web' check (char_length(source) <= 50),
  status text not null default 'new' check (status in ('new', 'contacted', 'won', 'lost', 'spam'))
);

create index inquiries_created_idx on public.inquiries (created_at desc);

alter table public.inquiries enable row level security;

-- Insert only, and only a new inquiry from the web: callers cannot set the status or the time.
create policy "inquiries: anyone submits" on public.inquiries
  for insert to anon, authenticated
  with check (status = 'new' and source = 'web');

revoke select, update, delete on public.inquiries from anon, authenticated;
