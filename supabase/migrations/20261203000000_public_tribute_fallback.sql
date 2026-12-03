-- =============================================================================
-- Written tributes without the server's secret key.
--
-- The website normally stores tributes with the Supabase secret (service-role)
-- key. When that key is not configured, it calls this function with the
-- public (publishable) key instead. The function only ever creates a PENDING,
-- un-featured tribute with no photograph, and limits how many can arrive.
-- =============================================================================

create or replace function public.submit_tribute(
  p_contributor_name text,
  p_relationship text,
  p_email text,
  p_title text,
  p_message text,
  p_location text,
  p_ip_hash text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_ip_hash is null or char_length(p_ip_hash) < 16 or char_length(p_ip_hash) > 128 then
    raise exception 'invalid_request';
  end if;

  -- Per-visitor limit (matches the website's own limit).
  if (select count(*) from submission_attempts
      where ip_hash = p_ip_hash and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'rate_limited';
  end if;

  -- Site-wide flood guard, since this function is reachable with the public key.
  if (select count(*) from tributes where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'busy';
  end if;

  insert into submission_attempts (ip_hash) values (p_ip_hash);

  -- Table constraints enforce lengths and allowed relationships.
  insert into tributes (contributor_name, relationship, email_private, title, message, location, status, is_featured)
  values (
    btrim(p_contributor_name),
    p_relationship,
    nullif(btrim(coalesce(p_email, '')), ''),
    nullif(btrim(coalesce(p_title, '')), ''),
    btrim(p_message),
    nullif(btrim(coalesce(p_location, '')), ''),
    'pending',
    false
  );
end;
$$;

revoke all on function public.submit_tribute(text, text, text, text, text, text, text) from public;
grant execute on function public.submit_tribute(text, text, text, text, text, text, text) to anon, authenticated;

-- Lets the website's /api/health check confirm this fallback is installed.
create or replace function public.tribute_fallback_ready()
returns boolean
language sql
stable
as $$ select true $$;

grant execute on function public.tribute_fallback_ready() to anon, authenticated;

-- Photographs the family attaches to a tribute from the dashboard are stored
-- in the public gallery bucket, so image_path may now hold a full URL (public)
-- or a path in the private tribute-photos bucket (visitor uploads).
comment on column public.tributes.image_path is
  'Either a path in the private tribute-photos bucket, or a public URL for photos attached by the family.';
