-- =============================================================================
-- 1. Public photo sharing ("Share Photographs"), moderated like tributes.
-- 2. Credit line on gallery photographs.
-- 3. The first family photographs, bundled with the site under /photos/.
-- =============================================================================

-- Who shared a gallery photograph (shown as "Shared by …"). Null for photos
-- the family uploads directly.
alter table public.gallery_images
  add column if not exists contributed_by text
  check (contributed_by is null or char_length(contributed_by) <= 160);

-- -----------------------------------------------------------------------------
-- Photo submissions from visitors. Stored privately; an administrator approves
-- each one into the public gallery. Nothing is published automatically.
-- -----------------------------------------------------------------------------

create table public.photo_submissions (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null,
  contributor_name text not null check (char_length(contributor_name) between 2 and 120),
  relationship text not null check (relationship in (
    'son', 'daughter', 'spouse', 'relative', 'friend', 'colleague',
    'neighbour', 'church-member', 'other'
  )),
  email_private text check (email_private is null or char_length(email_private) <= 254),
  title text not null check (char_length(title) between 1 and 120),
  description text check (description is null or char_length(description) <= 1000),
  image_date text check (image_date is null or char_length(image_date) <= 60),
  image_path text not null,
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  gallery_image_id uuid references public.gallery_images (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index photo_submissions_status_created_idx
  on public.photo_submissions (status, created_at desc);
create index photo_submissions_batch_idx on public.photo_submissions (batch_id);

create trigger photo_submissions_updated_at
  before update on public.photo_submissions
  for each row execute function public.set_updated_at();

alter table public.photo_submissions enable row level security;

-- Visitors never read submissions; the server inserts them with the service
-- role after validation and rate limiting. Administrators review them.
create policy "admins read photo submissions" on public.photo_submissions
  for select to authenticated using (public.is_admin());
create policy "admins update photo submissions" on public.photo_submissions
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete photo submissions" on public.photo_submissions
  for delete to authenticated using (public.is_admin());

revoke all on public.photo_submissions from anon;

-- -----------------------------------------------------------------------------
-- First family photographs (files live in the site's /public/photos folder).
-- Captions are left for the family to write in the dashboard.
-- -----------------------------------------------------------------------------

insert into public.gallery_images (image_url, alt_text, category, width, height, display_order, is_featured)
select v.image_url, v.alt_text, 'other-memories', v.width, v.height, v.display_order, v.is_featured
from (values
  ('/photos/outdoors-together.jpg',
   'Olaosebikan Taiwo standing outdoors under a cloudy sky beside a young man in a suit, hard hat and green sash',
   1350, 1800, 0, true),
  ('/photos/portrait-cream-agbada.jpg',
   'Olaosebikan Taiwo smiling in a cream agbada with brown embroidery and a dark cap, against a blue backdrop',
   715, 910, 1, false),
  ('/photos/portrait-green-attire.jpg',
   'Olaosebikan Taiwo smiling in a green patterned outfit and a green cap',
   1350, 1800, 2, false),
  ('/photos/portrait-navy-suit.jpg',
   'Olaosebikan Taiwo in a navy shirt, trousers and hat, standing in front of a house with ornate iron gates',
   960, 1280, 3, false)
) as v(image_url, alt_text, width, height, display_order, is_featured)
where not exists (select 1 from public.gallery_images g where g.image_url = v.image_url);

-- Use the studio portrait for the homepage (and social previews) and the green
-- portrait beside the welcome message — only where nothing has been chosen yet.
update public.memorial_profile
set hero_image = '/photos/portrait-cream-agbada.jpg',
    hero_image_alt = 'Olaosebikan Taiwo smiling in a cream agbada with brown embroidery and a dark cap'
where id = 1 and hero_image is null;

update public.memorial_profile
set welcome_image = '/photos/portrait-green-attire.jpg',
    welcome_image_alt = 'Olaosebikan Taiwo smiling in a green patterned outfit and a green cap'
where id = 1 and welcome_image is null;
