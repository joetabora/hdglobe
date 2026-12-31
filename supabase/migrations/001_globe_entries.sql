-- Harley Globe: visitor check-in points for the live globe.
-- Run this in the Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.globe_entries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location text not null,
  lat double precision not null,
  lng double precision not null,
  dealership text,
  created_at timestamptz not null default now(),
  constraint globe_entries_name_length check (char_length(name) between 1 and 80),
  constraint globe_entries_location_length check (char_length(location) between 2 and 120),
  constraint globe_entries_lat_range check (lat >= -90 and lat <= 90),
  constraint globe_entries_lng_range check (lng >= -180 and lng <= 180)
);

alter table public.globe_entries enable row level security;

revoke all on table public.globe_entries from anon, authenticated;

grant select on table public.globe_entries to anon, authenticated;

drop policy if exists "Public can read globe entries" on public.globe_entries;

create policy "Public can read globe entries"
  on public.globe_entries
  for select
  to anon, authenticated
  using (true);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'globe_entries'
  ) then
    alter publication supabase_realtime add table public.globe_entries;
  end if;
end $$;
