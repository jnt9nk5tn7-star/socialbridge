-- Scheduled jobs through pg_cron + pg_net instead of Vercel Cron (the Hobby plan allows only daily crons).
--
-- Every job calls an HTTP endpoint with "Authorization: Bearer <secret>". The address and the secret come
-- from Supabase Vault, so nothing secret lives in this file, and a job does nothing until both exist:
--   app_url,   app_cron_secret    → <app>/api/cron/publish | metrics | tokens   (CRON_SECRET of the app)
--   admin_url, admin_cron_secret  → <admin>/api/cron/jobs | monitoring         (CRON_SECRET of the admin)
-- Optional app_bypass / admin_bypass: Vercel "Protection Bypass for Automation" secret, sent as
-- x-vercel-protection-bypass, for deployments behind Vercel Authentication (previews).
-- Set them once in the SQL editor:
--   select vault.create_secret('https://app.example.com', 'app_url');
--   select vault.create_secret('<CRON_SECRET>', 'app_cron_secret');
--
-- Where pg_cron or pg_net is missing (PGlite in tests), the migration only prints a notice.

do $migration$
begin
  if not exists (select 1 from pg_available_extensions where name = 'pg_cron')
     or not exists (select 1 from pg_available_extensions where name = 'pg_net') then
    raise notice 'pg_cron or pg_net is not available: scheduled jobs are not set up';
    return;
  end if;

  create extension if not exists pg_cron;
  create extension if not exists pg_net with schema extensions;

  -- Not in an exposed schema: PostgREST must not offer these functions to anyone.
  create schema if not exists scheduler;
  revoke all on schema scheduler from public;

  execute $sql$
    create or replace function scheduler.call_endpoint(target text, path text, timeout_ms integer default 60000)
    returns bigint
    language plpgsql
    set search_path = ''
    as $fn$
    declare
      base text;
      secret text;
      bypass text;
      headers jsonb;
    begin
      select decrypted_secret into base from vault.decrypted_secrets where name = target || '_url';
      select decrypted_secret into secret from vault.decrypted_secrets where name = target || '_cron_secret';
      if base is null or secret is null then
        return null;
      end if;
      select decrypted_secret into bypass from vault.decrypted_secrets where name = target || '_bypass';
      headers := jsonb_build_object('Authorization', 'Bearer ' || secret);
      if bypass is not null then
        headers := headers || jsonb_build_object('x-vercel-protection-bypass', bypass);
      end if;
      return net.http_get(
        url := rtrim(base, '/') || path,
        headers := headers,
        timeout_milliseconds := timeout_ms
      );
    end
    $fn$
  $sql$;
  revoke all on function scheduler.call_endpoint(text, text, integer) from public;

  -- cron.schedule with a name replaces an existing job of that name, so this can run again.
  -- The app's cron route may run up to 300 s, the admin's up to 60 s.
  perform cron.schedule('app-publish', '* * * * *', $job$select scheduler.call_endpoint('app', '/api/cron/publish', 290000)$job$);
  perform cron.schedule('app-metrics', '0 * * * *', $job$select scheduler.call_endpoint('app', '/api/cron/metrics', 290000)$job$);
  perform cron.schedule('app-tokens', '30 3 * * *', $job$select scheduler.call_endpoint('app', '/api/cron/tokens', 290000)$job$);
  perform cron.schedule('admin-jobs', '* * * * *', $job$select scheduler.call_endpoint('admin', '/api/cron/jobs', 60000)$job$);
  perform cron.schedule('admin-monitoring', '*/5 * * * *', $job$select scheduler.call_endpoint('admin', '/api/cron/monitoring', 60000)$job$);

  -- pg_cron keeps every run in cron.job_run_details; drop runs older than a week once a day.
  perform cron.schedule('cron-history-cleanup', '15 4 * * *',
    $job$delete from cron.job_run_details where end_time < now() - interval '7 days'$job$);
end
$migration$;
