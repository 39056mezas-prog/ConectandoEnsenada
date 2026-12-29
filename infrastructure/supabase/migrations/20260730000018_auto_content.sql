-- ============================================================================
-- 18 · Automatic content
--
-- Lets the daily job (/api/cron/sync) fill the site by itself:
--   · places  ← OpenStreetMap (ODbL, credited in the footer and on every place map)
--   · articles ← RSS feeds of local outlets: headline + short summary + link to the source
--
-- The write functions are callable ONLY with the service role key.
-- Additive: no existing row is changed or removed.
-- ============================================================================

-- 'original' and 'aggregated' are what the RUNBOOK and the story page already use.
alter table content.articles drop constraint if exists articles_source_type_check;
alter table content.articles add constraint articles_source_type_check
  check (source_type in ('editorial', 'original', 'government', 'aggregated'));
create unique index if not exists articles_aggregated_url_key
  on content.articles (source_url) where source_type = 'aggregated';

alter table directory.places add column if not exists osm_id text;
create unique index if not exists places_osm_id_key on directory.places (osm_id);
comment on column directory.places.osm_id is
  'OpenStreetMap id (n123 / w123 / r123). NULL = added by a person; the sync never touches those.';

-- One row per job, so opening the job URL again and again does nothing.
create table if not exists directory.sync_runs (
  source     text primary key,
  claimed_at timestamptz not null default now()
);
alter table directory.sync_runs enable row level security; -- no policies: service role only
revoke all on directory.sync_runs from anon, authenticated;

create or replace function public.claim_sync(p_source text, p_min_minutes int default 60)
returns boolean
language sql security definer
set search_path = ''
as $$
  with claimed as (
    insert into directory.sync_runs as s (source, claimed_at) values (p_source, now())
    on conflict (source) do update set claimed_at = now()
      where s.claimed_at < now() - make_interval(mins => p_min_minutes)
    returning 1
  )
  select exists (select 1 from claimed);
$$;

-- ── News: insert new stories, never overwrite existing ones ─────────────────
create or replace function public.sync_news(p_rows jsonb)
returns int
language sql security definer
set search_path = ''
as $$
  with ins as (
    insert into content.articles
      (title_es, slug, excerpt_es, category_id, source_type, source_name, source_url, status, published_at)
    select r.title_es, r.slug, r.excerpt_es, c.id, 'aggregated', r.source_name, r.source_url, 'published', r.published_at
    from jsonb_to_recordset(p_rows) as r(
      title_es text, slug text, excerpt_es text, category_slug text,
      source_name text, source_url text, published_at timestamptz)
    left join public.categories c on c.module = 'news' and c.slug = r.category_slug
    on conflict do nothing
    returning 1
  )
  select count(*)::int from ins;
$$;

-- ── Places: p_rows is the COMPLETE current list from OpenStreetMap ──────────
-- Hands off anything a person owns (owner_id), checked (verified) or moderated (status).
create or replace function public.sync_places(p_rows jsonb)
returns json
language plpgsql security definer
set search_path = ''
as $$
declare
  v_incoming int := jsonb_array_length(p_rows);
  v_current  int;
  v_saved    int;
  v_hidden   int := 0;
begin
  select count(*) into v_current from directory.places
  where osm_id is not null and status = 'active' and deleted_at is null;

  insert into directory.places as p
    (osm_id, place_type, category_id, name_es, name_en, slug, short_desc_es, address, neighborhood,
     latitude, longitude, phone, website, status, published_at)
  select r.osm_id, r.place_type::public.place_type, c.id, r.name_es, r.name_en, r.slug, r.short_desc_es,
         r.address, r.neighborhood, r.latitude, r.longitude, r.phone, r.website, 'active', now()
  from jsonb_to_recordset(p_rows) as r(
    osm_id text, place_type text, category_module text, category_slug text, name_es text, name_en text,
    slug text, short_desc_es text, address text, neighborhood text,
    latitude numeric, longitude numeric, phone text, website text)
  left join public.categories c on c.module = r.category_module and c.slug = r.category_slug
  on conflict (osm_id) do update set
    place_type = excluded.place_type, category_id = excluded.category_id,
    name_es = excluded.name_es, name_en = excluded.name_en, short_desc_es = excluded.short_desc_es,
    address = excluded.address, neighborhood = excluded.neighborhood,
    latitude = excluded.latitude, longitude = excluded.longitude,
    phone = excluded.phone, website = excluded.website, deleted_at = null
  where p.owner_id is null and not p.verified and p.status = 'active'
    and (p.place_type, p.category_id, p.name_es, p.name_en, p.short_desc_es, p.address, p.neighborhood,
         p.latitude, p.longitude, p.phone, p.website, p.deleted_at)
      is distinct from
        (excluded.place_type, excluded.category_id, excluded.name_es, excluded.name_en, excluded.short_desc_es,
         excluded.address, excluded.neighborhood, round(excluded.latitude, 7), round(excluded.longitude, 7),
         excluded.phone, excluded.website, null::timestamptz);
  get diagnostics v_saved = row_count;

  -- Hide places that are gone from the map, unless the list looks cut short.
  if v_incoming > 0 and v_incoming >= v_current * 0.7 then
    update directory.places p set deleted_at = now()
    where p.osm_id is not null and p.owner_id is null and not p.verified
      and p.status = 'active' and p.deleted_at is null
      and not exists (select 1 from jsonb_array_elements(p_rows) e where e ->> 'osm_id' = p.osm_id);
    get diagnostics v_hidden = row_count;
  end if;

  return json_build_object('received', v_incoming, 'saved', v_saved, 'hidden', v_hidden);
end;
$$;

revoke all on function public.claim_sync(text, int) from public, anon, authenticated;
revoke all on function public.sync_news(jsonb)      from public, anon, authenticated;
revoke all on function public.sync_places(jsonb)    from public, anon, authenticated;
grant execute on function public.claim_sync(text, int) to service_role;
grant execute on function public.sync_news(jsonb)      to service_role;
grant execute on function public.sync_places(jsonb)    to service_role;

-- ── search_places: same as migration 15 plus a stable order ─────────────────
-- Without a tiebreaker, pages repeat and skip places once there are many equal ones.
-- Among equals, places with more contact data go first.
create or replace function public.search_places(
  p_query       text,
  p_place_type  public.place_type default null,
  p_category_id uuid              default null,
  p_limit       integer           default 20,
  p_offset      integer           default 0
)
returns table (
  id uuid, place_type public.place_type, name_es text, name_en text, slug text, short_desc_es text,
  address text, neighborhood text, latitude numeric, longitude numeric, avg_rating numeric,
  review_count integer, verified boolean, featured boolean, plan_type public.plan_type,
  category_id uuid, rank real
)
language sql stable
set search_path = public, directory
as $$
  select
    p.id, p.place_type, p.name_es, p.name_en, p.slug, p.short_desc_es,
    p.address, p.neighborhood, p.latitude, p.longitude, p.avg_rating,
    p.review_count, p.verified, p.featured, p.plan_type, p.category_id,
    case when p_query is null or p_query = '' then 0::real
         else ts_rank(p.fts_es, websearch_to_tsquery('spanish', public.f_unaccent(p_query))) end as rank
  from directory.places p
  where
    p.status = 'active'
    and p.deleted_at is null
    and (p_place_type  is null or p.place_type  = p_place_type)
    and (p_category_id is null or p.category_id = p_category_id)
    and (
      p_query is null or p_query = ''
      or p.fts_es @@ websearch_to_tsquery('spanish', public.f_unaccent(p_query))
      or similarity(public.f_unaccent(p.name_es), public.f_unaccent(p_query)) > 0.2
    )
  order by
    case p.plan_type when 'enterprise' then 4 when 'pro' then 3 when 'starter' then 2 else 1 end desc,
    p.featured desc,
    rank desc,
    p.avg_rating desc,
    p.review_count desc,
    (p.phone is not null)::int + (p.website is not null)::int + (p.address is not null)::int desc,
    p.name_es,
    p.id
  limit  least(greatest(p_limit, 1), 100)
  offset greatest(p_offset, 0);
$$;
