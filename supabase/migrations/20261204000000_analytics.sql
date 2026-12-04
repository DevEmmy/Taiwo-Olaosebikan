-- =============================================================================
-- Privacy-friendly analytics, stored in this database.
--
-- No cookies and no personal data: a visitor is a hash of (secret salt, IP,
-- browser, date) made on the server, so it changes every day and cannot be
-- traced back. Country comes from Cloudflare; device from the browser type.
-- =============================================================================

create table public.analytics_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  event text not null check (event in (
    'page_view',
    'share_whatsapp', 'share_native', 'copy_link',
    'tribute_started', 'tribute_submitted', 'photos_submitted',
    'tribute_opened', 'photo_opened', 'gallery_filtered'
  )),
  path text check (path is null or char_length(path) <= 300),
  referrer text check (referrer is null or char_length(referrer) <= 200),
  source text check (source is null or char_length(source) <= 60),
  country text check (country is null or char_length(country) <= 3),
  device text check (device is null or device in ('mobile', 'tablet', 'desktop')),
  visitor text not null check (char_length(visitor) between 16 and 64),
  detail text check (detail is null or char_length(detail) <= 200)
);

create index analytics_events_created_idx on public.analytics_events (created_at desc);
create index analytics_events_event_created_idx on public.analytics_events (event, created_at desc);

alter table public.analytics_events enable row level security;
create policy "admins read analytics" on public.analytics_events
  for select to authenticated using (public.is_admin());
revoke all on public.analytics_events from anon;

-- Records one event. Called by the website's /api/track endpoint with the
-- public key; values are length-checked by the table and capped per visitor.
create or replace function public.track_event(
  p_event text,
  p_path text,
  p_referrer text,
  p_source text,
  p_country text,
  p_device text,
  p_visitor text,
  p_detail text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Quietly ignore floods from a single visitor (300 events in 10 minutes).
  if (select count(*) from analytics_events
      where visitor = p_visitor and created_at > now() - interval '10 minutes') >= 300 then
    return;
  end if;
  insert into analytics_events (event, path, referrer, source, country, device, visitor, detail)
  values (
    p_event,
    left(p_path, 300),
    nullif(left(p_referrer, 200), ''),
    nullif(left(p_source, 60), ''),
    nullif(left(upper(p_country), 3), ''),
    p_device,
    p_visitor,
    nullif(left(p_detail, 200), '')
  );
end;
$$;

revoke all on function public.track_event(text, text, text, text, text, text, text, text) from public;
grant execute on function public.track_event(text, text, text, text, text, text, text, text) to anon, authenticated;

-- Everything the dashboard's Analytics page shows, in one call. Admins only.
create or replace function public.analytics_summary(p_days integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  since timestamptz := now() - make_interval(days => greatest(1, least(coalesce(p_days, 30), 3650)));
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'not_authorized';
  end if;

  with ev as (select * from analytics_events where created_at >= since),
  views as (select * from ev where event = 'page_view')
  select jsonb_build_object(
    'days', greatest(1, least(coalesce(p_days, 30), 3650)),
    'totals', jsonb_build_object(
      'views', (select count(*) from views),
      'visitors', (select count(distinct visitor) from views),
      'tribute_started', (select count(*) from ev where event = 'tribute_started'),
      'tribute_submitted', (select count(*) from ev where event = 'tribute_submitted'),
      'photos_submitted', (select count(*) from ev where event = 'photos_submitted'),
      'shares', (select count(*) from ev where event in ('share_whatsapp', 'share_native', 'copy_link')),
      'tribute_opened', (select count(*) from ev where event = 'tribute_opened'),
      'photo_opened', (select count(*) from ev where event = 'photo_opened')
    ),
    'daily', coalesce((
      select jsonb_agg(jsonb_build_object('day', d::date, 'views', coalesce(v.views, 0), 'visitors', coalesce(v.visitors, 0)) order by d)
      from generate_series(date_trunc('day', since), date_trunc('day', now()), interval '1 day') d
      left join (
        select date_trunc('day', created_at) as day, count(*) as views, count(distinct visitor) as visitors
        from views group by 1
      ) v on v.day = d
    ), '[]'::jsonb),
    'pages', coalesce((
      select jsonb_agg(x) from (
        select path as label, count(*) as views, count(distinct visitor) as visitors
        from views group by path order by count(*) desc limit 12
      ) x
    ), '[]'::jsonb),
    'sources', coalesce((
      select jsonb_agg(x) from (
        select coalesce(source, referrer, 'Direct / unknown') as label, count(distinct visitor) as visitors
        from views group by 1 order by 2 desc limit 10
      ) x
    ), '[]'::jsonb),
    'countries', coalesce((
      select jsonb_agg(x) from (
        select coalesce(country, '??') as label, count(distinct visitor) as visitors
        from views group by 1 order by 2 desc limit 10
      ) x
    ), '[]'::jsonb),
    'devices', coalesce((
      select jsonb_agg(x) from (
        select coalesce(device, 'unknown') as label, count(distinct visitor) as visitors
        from views group by 1 order by 2 desc
      ) x
    ), '[]'::jsonb),
    'shares', coalesce((
      select jsonb_agg(x) from (
        select event as label, count(*) as count
        from ev where event in ('share_whatsapp', 'share_native', 'copy_link')
        group by event order by 2 desc
      ) x
    ), '[]'::jsonb),
    'recent', coalesce((
      select jsonb_agg(x) from (
        select created_at, event, path, country, device, source, detail
        from ev where event <> 'page_view' order by created_at desc limit 40
      ) x
    ), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

revoke all on function public.analytics_summary(integer) from public;
grant execute on function public.analytics_summary(integer) to authenticated;
