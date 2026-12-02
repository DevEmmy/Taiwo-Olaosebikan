-- Initial content for the memorial. Mirrors src/content/defaults.ts.
-- Entries with is_placeholder = true are shown publicly as "still being
-- gathered" and highlighted in the admin dashboard until they are edited.

insert into public.memorial_profile (
  id, full_name, date_of_birth, date_of_passing, memorial_title, tagline,
  introduction, welcome_heading, welcome_message, story_heading, story_preview,
  legacy_heading, legacy_intro, tribute_cta_heading, tribute_cta_message,
  hero_image, hero_image_alt, welcome_image, welcome_image_alt
) values (
  1,
  'Olaosebikan Taiwo',
  '1962-10-29',
  '2026-11-29',
  'A Life of Love and Legacy',
  'Forever remembered. Deeply loved. Never forgotten.',
  'Some lives leave footprints that time can never erase. Though your presence is no longer beside us, the love you gave, the lessons you taught, and the memories we shared will remain with us forever.',
  'A life worth celebrating. A legacy worth preserving.',
  E'Today, we remember and celebrate the life of Olaosebikan Taiwo.\n\nA father, a family man, and a person whose story continues through the lives he touched. His journey was filled with moments, relationships, experiences, and memories that deserve to be preserved.\n\nThis space is dedicated to celebrating his life, remembering the moments we shared, and bringing together the voices of everyone who knew and loved him.\n\nThough we can no longer create new memories together, the ones we carry will remain a part of us.',
  'Every life tells a story. This is his.',
  'From his beginnings to the family he built and the people he touched along the way, his story is being gathered here, chapter by chapter, by those who knew him best.',
  'More than the years he lived, we celebrate the lives he touched.',
  'The values he held, the lessons he passed on, and the way he made people feel continue in everyone who knew him.',
  'Your memories are part of his story.',
  'Did you share a moment with him? Have a story, memory, or a few words you''d like to share? We would love to hear from you.',
  '/photos/portrait-cream-agbada.jpg',
  'Olaosebikan Taiwo smiling in a cream agbada with brown embroidery and a dark cap',
  '/photos/portrait-green-attire.jpg',
  'Olaosebikan Taiwo smiling in a green patterned outfit and a green cap'
) on conflict (id) do nothing;

insert into public.biography_sections (slug, title, body, display_order, is_placeholder) values
  ('childhood', 'Childhood and upbringing', 'Where he was born and raised, his parents and siblings, and the home and community that shaped his earliest years.', 0, true),
  ('education', 'Education', 'The schools he attended, the teachers and classmates who mattered to him, and what he studied.', 1, true),
  ('early-adulthood', 'Early adulthood', 'The years in which he found his way: where he lived, the choices he made, and the people who walked with him.', 2, true),
  ('career', 'Career and professional journey', 'The work he did, the places he worked, and the colleagues who knew him.', 3, true),
  ('family', 'Marriage and family', 'The family he built and the home he made.', 4, true),
  ('friendships', 'Friendships and community', 'His friends, his neighbours, his place of worship, and the community he belonged to.', 5, true),
  ('values', 'Values and personal principles', 'What he believed in and how he lived those beliefs each day.', 6, true),
  ('legacy', 'Life lessons and legacy', 'The lessons he passed on and the legacy that continues through those who loved him.', 7, true)
on conflict (slug) do nothing;

insert into public.legacy_items (title, description, display_order, is_placeholder)
select * from (values
  ('A value he lived by', 'A principle he held close.', 0, true),
  ('A lesson he taught', 'Something he passed on to those around him.', 1, true),
  ('Something he often said', 'Words the family still hears in his voice.', 2, true),
  ('How he made people feel', 'What people remember most about being with him.', 3, true)
) as v(title, description, display_order, is_placeholder)
where not exists (select 1 from public.legacy_items);

insert into public.timeline_milestones (year, title, description, category, display_order, is_placeholder)
select * from (values
  ('29 October 1962', 'Born', 'Olaosebikan Taiwo is born.', 'Early Life', 0, false),
  ('Year to be added', 'Education', 'A milestone from his school years.', 'Youth and Education', 1, true),
  ('Year to be added', 'Career', 'A milestone from his working life.', 'Career', 2, true),
  ('Year to be added', 'Family', 'A milestone in the family he built.', 'Family', 3, true),
  ('29 November 2026', 'Passed on', 'He passed away, deeply loved and forever remembered.', 'Later Years', 4, false)
) as v(year, title, description, category, display_order, is_placeholder)
where not exists (select 1 from public.timeline_milestones);
