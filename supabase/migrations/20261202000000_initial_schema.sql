-- =============================================================================
-- A Life of Love and Legacy — Olaosebikan Taiwo memorial
-- Initial schema: content, gallery, timeline, tributes, admin access, storage.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- Administrators
-- -----------------------------------------------------------------------------

create table public.admin_users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users (id) on delete cascade,
  role text not null default 'admin' check (role in ('owner', 'admin', 'editor')),
  created_at timestamptz not null default now()
);

-- SECURITY DEFINER so policies can call it without exposing admin_users.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where auth_user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- -----------------------------------------------------------------------------
-- Memorial profile (single row) — identity, dates, and all editable copy.
-- -----------------------------------------------------------------------------

create table public.memorial_profile (
  id smallint primary key default 1 check (id = 1),
  full_name text not null,
  date_of_birth date not null,
  date_of_passing date not null,
  memorial_title text not null,
  tagline text not null,
  introduction text not null,
  welcome_heading text not null,
  welcome_message text not null,
  story_heading text not null,
  story_preview text not null,
  legacy_heading text not null,
  legacy_intro text not null,
  tribute_cta_heading text not null,
  tribute_cta_message text not null,
  biography text,
  hero_image text,
  hero_image_alt text,
  welcome_image text,
  welcome_image_alt text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint memorial_dates_valid check (date_of_passing >= date_of_birth)
);

create trigger memorial_profile_updated_at
  before update on public.memorial_profile
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Biography ("His Story") sections
-- -----------------------------------------------------------------------------

create table public.biography_sections (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null check (char_length(title) between 1 and 160),
  body text not null default '',
  image_url text,
  image_alt text,
  display_order integer not null default 0,
  is_placeholder boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index biography_sections_order_idx on public.biography_sections (display_order);

create trigger biography_sections_updated_at
  before update on public.biography_sections
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Legacy items (values, principles, teachings) shown on the homepage
-- -----------------------------------------------------------------------------

create table public.legacy_items (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '',
  display_order integer not null default 0,
  is_placeholder boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index legacy_items_order_idx on public.legacy_items (display_order);

create trigger legacy_items_updated_at
  before update on public.legacy_items
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Life timeline
-- -----------------------------------------------------------------------------

create table public.timeline_milestones (
  id uuid primary key default gen_random_uuid(),
  year text not null check (char_length(year) between 1 and 40),
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '',
  image_url text,
  category text,
  display_order integer not null default 0,
  is_placeholder boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index timeline_milestones_order_idx on public.timeline_milestones (display_order);

create trigger timeline_milestones_updated_at
  before update on public.timeline_milestones
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Gallery
-- -----------------------------------------------------------------------------

create table public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  storage_path text,
  caption text check (caption is null or char_length(caption) <= 500),
  alt_text text check (alt_text is null or char_length(alt_text) <= 300),
  category text not null default 'other-memories' check (category in (
    'early-life', 'youth-education', 'family', 'career',
    'friends-community', 'celebrations', 'later-years', 'other-memories'
  )),
  image_date text check (image_date is null or char_length(image_date) <= 60),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  display_order integer not null default 0,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index gallery_images_order_idx on public.gallery_images (display_order, created_at);
create index gallery_images_category_idx on public.gallery_images (category);
create index gallery_images_featured_idx on public.gallery_images (is_featured) where is_featured;

create trigger gallery_images_updated_at
  before update on public.gallery_images
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Tributes
-- -----------------------------------------------------------------------------

create table public.tributes (
  id uuid primary key default gen_random_uuid(),
  contributor_name text not null check (char_length(contributor_name) between 2 and 120),
  relationship text not null check (relationship in (
    'son', 'daughter', 'spouse', 'relative', 'friend', 'colleague',
    'neighbour', 'church-member', 'other'
  )),
  email_private text check (email_private is null or char_length(email_private) <= 254),
  title text check (title is null or char_length(title) <= 160),
  message text not null check (char_length(message) between 20 and 8000),
  image_path text,
  location text check (location is null or char_length(location) <= 120),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  is_featured boolean not null default false,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint featured_requires_approval check (not is_featured or status = 'approved')
);

create index tributes_status_created_idx on public.tributes (status, created_at desc);
create index tributes_featured_idx on public.tributes (is_featured) where is_featured;

create trigger tributes_updated_at
  before update on public.tributes
  for each row execute function public.set_updated_at();

-- Keep approved_at in step with status changes.
create or replace function public.tributes_track_approval()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') then
    new.approved_at = now();
  elsif new.status <> 'approved' then
    new.approved_at = null;
    new.is_featured = false;
  end if;
  return new;
end;
$$;

create trigger tributes_track_approval
  before insert or update on public.tributes
  for each row execute function public.tributes_track_approval();

-- -----------------------------------------------------------------------------
-- Submission rate limiting (written only by the server with the service role)
-- -----------------------------------------------------------------------------

create table public.submission_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index submission_attempts_ip_created_idx
  on public.submission_attempts (ip_hash, created_at desc);

-- =============================================================================
-- Row Level Security
-- =============================================================================

alter table public.admin_users enable row level security;
alter table public.memorial_profile enable row level security;
alter table public.biography_sections enable row level security;
alter table public.legacy_items enable row level security;
alter table public.timeline_milestones enable row level security;
alter table public.gallery_images enable row level security;
alter table public.tributes enable row level security;
alter table public.submission_attempts enable row level security;

-- admin_users: an admin may see the admin list; changes happen via SQL only.
create policy "admins read admin list" on public.admin_users
  for select to authenticated using (public.is_admin());

-- Public content: readable by everyone, writable by admins.
create policy "public read profile" on public.memorial_profile
  for select to anon, authenticated using (true);
create policy "admins update profile" on public.memorial_profile
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read biography" on public.biography_sections
  for select to anon, authenticated using (true);
create policy "admins manage biography" on public.biography_sections
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read legacy" on public.legacy_items
  for select to anon, authenticated using (true);
create policy "admins manage legacy" on public.legacy_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read timeline" on public.timeline_milestones
  for select to anon, authenticated using (true);
create policy "admins manage timeline" on public.timeline_milestones
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "public read gallery" on public.gallery_images
  for select to anon, authenticated using (true);
create policy "admins manage gallery" on public.gallery_images
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Tributes: the public sees approved tributes only; admins see and manage all.
-- Submissions are inserted by the server (service role) after validation and
-- rate limiting, so anonymous clients have no direct INSERT policy.
create policy "public read approved tributes" on public.tributes
  for select to anon using (status = 'approved');
-- Signed-in users who are not administrators see nothing (and so can never
-- read contributor emails, even if sign-ups are accidentally left open).
create policy "admins read all tributes" on public.tributes
  for select to authenticated using (public.is_admin());
create policy "admins update tributes" on public.tributes
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete tributes" on public.tributes
  for delete to authenticated using (public.is_admin());

-- submission_attempts: no policies → only the service role can touch it.

-- Column privileges: contributor emails never leave the database for anon.
revoke select on public.tributes from anon;
grant select (
  id, contributor_name, relationship, title, message, image_path, location,
  status, is_featured, approved_at, created_at, updated_at
) on public.tributes to anon;

revoke all on public.submission_attempts from anon, authenticated;

-- =============================================================================
-- Storage
--   gallery         public bucket for gallery, portrait and biography photos
--   tribute-photos  private bucket; approved photos are served via signed URLs
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('gallery', 'gallery', true, 15728640,
    array['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('tribute-photos', 'tribute-photos', false, 8388608,
    array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "public read gallery bucket" on storage.objects
  for select to anon, authenticated using (bucket_id = 'gallery');
create policy "admins write gallery bucket" on storage.objects
  for insert to authenticated with check (bucket_id = 'gallery' and public.is_admin());
create policy "admins update gallery bucket" on storage.objects
  for update to authenticated using (bucket_id = 'gallery' and public.is_admin());
create policy "admins delete gallery bucket" on storage.objects
  for delete to authenticated using (bucket_id = 'gallery' and public.is_admin());

create policy "admins read tribute photos" on storage.objects
  for select to authenticated using (bucket_id = 'tribute-photos' and public.is_admin());
create policy "admins delete tribute photos" on storage.objects
  for delete to authenticated using (bucket_id = 'tribute-photos' and public.is_admin());
