-- RLS assertions. Any failure raises an exception and aborts.
\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');
insert into public.admin_users (auth_user_id, role) values ('00000000-0000-0000-0000-00000000000a', 'owner');

-- Server (service role) inserts one tribute of each status.
set role service_role;
insert into public.tributes (contributor_name, relationship, email_private, message, status)
values ('Pending Person', 'friend', 'p@example.com', 'A pending tribute that is long enough.', 'pending'),
       ('Approved Person', 'colleague', 'a@example.com', 'An approved tribute that is long enough.', 'approved'),
       ('Rejected Person', 'neighbour', 'r@example.com', 'A rejected tribute that is long enough.', 'rejected');
reset role;

-- Anonymous visitor
set role anon;
do $$ begin
  if (select count(*) from public.tributes) <> 1 then raise exception 'anon should see exactly 1 approved tribute'; end if;
  if exists (select 1 from public.tributes where status <> 'approved') then raise exception 'anon saw unapproved'; end if;
end $$;
do $$ begin
  perform email_private from public.tributes;
  raise exception 'anon could read email_private';
exception when insufficient_privilege then null; end $$;
do $$ begin
  insert into public.tributes (contributor_name, relationship, message) values ('Sneaky', 'friend', 'Trying to insert directly as anon.');
  raise exception 'anon could insert directly';
exception when insufficient_privilege then null; end $$;
update public.tributes set status = 'approved';
delete from public.tributes;
reset role;
do $$ begin
  if (select count(*) from public.tributes where status = 'approved') <> 1 then raise exception 'anon changed statuses'; end if;
  if (select count(*) from public.tributes) <> 3 then raise exception 'anon deleted rows'; end if;
end $$;

-- Signed-in non-admin
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
do $$ begin
  if (select count(*) from public.tributes) <> 0 then raise exception 'non-admin can read tributes (and emails)'; end if;
end $$;
update public.tributes set status = 'approved';
update public.memorial_profile set tagline = 'hacked';
reset role;
do $$ begin
  if (select count(*) from public.tributes where status = 'approved') <> 1 then raise exception 'non-admin moderated'; end if;
  if (select tagline from public.memorial_profile) = 'hacked' then raise exception 'non-admin edited profile'; end if;
end $$;

-- Admin
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
do $$ begin
  if (select count(*) from public.tributes) <> 3 then raise exception 'admin should see all tributes'; end if;
end $$;
update public.tributes set status = 'approved', is_featured = true where contributor_name = 'Pending Person';
update public.tributes set status = 'rejected' where contributor_name = 'Approved Person';
insert into public.gallery_images (image_url, category) values ('https://example.com/a.jpg', 'family');
update public.memorial_profile set tagline = 'Edited by admin';
reset role;
do $$ begin
  if not (select is_featured and approved_at is not null from public.tributes where contributor_name = 'Pending Person') then raise exception 'approval trigger'; end if;
  if (select is_featured or approved_at is not null from public.tributes where contributor_name = 'Approved Person') then raise exception 'unapprove should clear feature'; end if;
  if (select tagline from public.memorial_profile) <> 'Edited by admin' then raise exception 'admin edit failed'; end if;
end $$;
select 'ALL RLS TESTS PASSED' as result;

-- ---------------------------------------------------------------------------
-- Photo submissions (migration 2)
-- ---------------------------------------------------------------------------
set role service_role;
insert into public.photo_submissions (batch_id, contributor_name, relationship, email_private, title, image_path)
values (gen_random_uuid(), 'Photo Person', 'relative', 'photo@example.com', 'At the reunion', 'photos/2026-12/x.jpg');
reset role;

set role anon;
do $$ begin
  perform 1 from public.photo_submissions;
  raise exception 'anon could read photo submissions';
exception when insufficient_privilege then null; end $$;
do $$ begin
  insert into public.photo_submissions (batch_id, contributor_name, relationship, title, image_path)
  values (gen_random_uuid(), 'Sneaky', 'friend', 'x', 'photos/y.jpg');
  raise exception 'anon could insert photo submissions';
exception when insufficient_privilege then null; end $$;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
do $$ begin
  if (select count(*) from public.photo_submissions) <> 0 then raise exception 'non-admin can read photo submissions'; end if;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
do $$ begin
  if (select count(*) from public.photo_submissions) <> 1 then raise exception 'admin cannot read photo submissions'; end if;
end $$;
update public.photo_submissions set status = 'approved';
reset role;

do $$ begin
  if (select count(*) from public.gallery_images where image_url like '/photos/%') <> 4 then raise exception 'family photos not seeded'; end if;
  if (select hero_image from public.memorial_profile) is distinct from '/photos/portrait-cream-agbada.jpg' then raise exception 'hero not set'; end if;
end $$;
select 'PHOTO TESTS PASSED' as result;

-- ---------------------------------------------------------------------------
-- Public tribute fallback (migration 3)
-- ---------------------------------------------------------------------------
delete from public.submission_attempts;
set role anon;
select public.submit_tribute('Fallback Person', 'friend', 'f@example.com', 'Title', 'A tribute sent through the public fallback.', 'Ibadan', repeat('a', 64));
do $$ begin
  -- anon still cannot see the pending tribute it just created
  if exists (select 1 from public.tributes where contributor_name = 'Fallback Person') then raise exception 'anon can see pending fallback tribute'; end if;
  if not public.tribute_fallback_ready() then raise exception 'ready check'; end if;
end $$;
-- invalid relationship is rejected by table constraints
do $$ begin
  perform public.submit_tribute('Bad Person', 'enemy', null, null, 'A message that is long enough to pass.', null, repeat('b', 64));
  raise exception 'invalid relationship accepted';
exception when check_violation then null; end $$;
-- per-visitor rate limit
select public.submit_tribute('Fallback Person', 'friend', null, null, 'Second tribute through the fallback path.', null, repeat('c', 64)) from generate_series(1, 5);
do $$ begin
  perform public.submit_tribute('Fallback Person', 'friend', null, null, 'Sixth tribute should be rate limited.', null, repeat('c', 64));
  raise exception 'rate limit not applied';
exception when raise_exception then
  if sqlerrm <> 'rate_limited' then raise; end if;
end $$;
reset role;
do $$ begin
  if (select count(*) from public.tributes where contributor_name = 'Fallback Person') <> 6 then raise exception 'fallback inserts wrong'; end if;
  if exists (select 1 from public.tributes where contributor_name = 'Fallback Person' and (status <> 'pending' or is_featured or image_path is not null)) then
    raise exception 'fallback tribute not pending/plain';
  end if;
end $$;
select 'FALLBACK TESTS PASSED' as result;

-- ---------------------------------------------------------------------------
-- Pinned tribute (migration 4)
-- ---------------------------------------------------------------------------
update public.tributes set status = 'approved' where contributor_name = 'Approved Person';
update public.tributes set is_pinned = true where contributor_name = 'Approved Person';
do $$ begin
  update public.tributes set is_pinned = true where contributor_name = 'Pending Person';
  raise exception 'two tributes pinned';
exception when unique_violation then null; end $$;
set role anon;
do $$ begin
  if (select count(*) from public.tributes where is_pinned) <> 1 then raise exception 'anon cannot see pinned'; end if;
end $$;
reset role;
update public.tributes set status = 'rejected' where contributor_name = 'Approved Person';
do $$ begin
  if exists (select 1 from public.tributes where is_pinned) then raise exception 'unapproving did not unpin'; end if;
end $$;
select 'PIN TESTS PASSED' as result;

-- ---------------------------------------------------------------------------
-- Analytics (migration 5)
-- ---------------------------------------------------------------------------
set role anon;
select public.track_event('page_view', '/', 'google.com', null, 'ng', 'mobile', repeat('v', 32), null);
select public.track_event('page_view', '/gallery', null, 'qr', 'GB', 'desktop', repeat('w', 32), null);
select public.track_event('share_whatsapp', '/tributes', null, null, 'NG', 'mobile', repeat('v', 32), null);
do $$ begin
  perform 1 from public.analytics_events;
  raise exception 'anon can read analytics';
exception when insufficient_privilege then null; end $$;
do $$ begin
  perform public.track_event('hack', '/', null, null, null, null, repeat('x', 32), null);
  raise exception 'unknown event accepted';
exception when check_violation then null; end $$;
do $$ begin
  perform public.analytics_summary(30);
  raise exception 'anon can read summary';
exception when insufficient_privilege or raise_exception then null; end $$;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
do $$ begin
  perform public.analytics_summary(30);
  raise exception 'non-admin can read summary';
exception when raise_exception then
  if sqlerrm <> 'not_authorized' then raise; end if;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
do $$
declare s jsonb := public.analytics_summary(7);
begin
  if (s->'totals'->>'views')::int <> 2 then raise exception 'views %', s->'totals'; end if;
  if (s->'totals'->>'visitors')::int <> 2 then raise exception 'visitors'; end if;
  if (s->'totals'->>'shares')::int <> 1 then raise exception 'shares'; end if;
  if jsonb_array_length(s->'daily') < 7 then raise exception 'daily series'; end if;
  if (s->'countries'->0->>'label') not in ('NG', 'GB') then raise exception 'country upper-casing'; end if;
end $$;
reset role;
select 'ANALYTICS TESTS PASSED' as result;
