-- ============================================================================
-- 19 · The database fetches its own content, on a schedule
--
-- Replaces the Vercel daily job of migration 18, so NO secret key is needed:
-- pg_cron calls run_sync(), which reads the site's public JSON lists
-- (/api/content/news and /api/content/places) and saves them.
--
-- See the last runs:  select * from cron.job_run_details order by start_time desc limit 10;
-- Run one by hand:    select private.run_sync('places');
-- Turn off:           select cron.unschedule('sync-places');
-- ============================================================================
create extension if not exists http with schema extensions;
create extension if not exists pg_cron;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.run_sync(p_source text)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_status int;
  v_body   text;
begin
  if p_source not in ('news', 'places') then
    raise exception 'unknown source: %', p_source;
  end if;
  -- The places list can take a minute when the map server is busy.
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '170000');
  select r.status, r.content into v_status, v_body
  from extensions.http_get('https://www.conectandoensenada.org/api/content/' || p_source) r;
  if v_status <> 200 then
    raise exception 'sync % failed: HTTP %', p_source, v_status;
  end if;
  if p_source = 'news' then
    return public.sync_news(v_body::jsonb)::text;
  end if;
  return public.sync_places(v_body::jsonb)::text;
end;
$$;
revoke all on function private.run_sync(text) from public, anon, authenticated;

select cron.schedule('sync-news',   '7 * * * *',  $$select private.run_sync('news')$$);
-- Four tries a day: the map server is sometimes busy. The list itself is cached 12 h.
select cron.schedule('sync-places', '20 1,7,13,19 * * *', $$select private.run_sync('places')$$);

-- claim_sync() and directory.sync_runs (migration 18) are no longer used. They are empty and
-- harmless; to remove them:
--   drop function if exists public.claim_sync(text, int);
--   drop table if exists directory.sync_runs;
