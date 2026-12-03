-- =============================================================================
-- Pin one tribute to the top of the homepage.
-- =============================================================================

alter table public.tributes
  add column if not exists is_pinned boolean not null default false;

-- Only an approved tribute can be pinned, and only one at a time.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'pinned_requires_approval') then
    alter table public.tributes
      add constraint pinned_requires_approval check (not is_pinned or status = 'approved');
  end if;
end $$;

create unique index if not exists tributes_one_pinned_idx
  on public.tributes (is_pinned) where is_pinned;

-- Visitors may see which tribute is pinned (still never the email column).
grant select (is_pinned) on public.tributes to anon;

-- Un-approving a tribute also unfeatures and unpins it.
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
    new.is_pinned = false;
  end if;
  return new;
end;
$$;
