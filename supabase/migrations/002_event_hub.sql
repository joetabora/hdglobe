-- Harley Globe event hub: current display view, ticker, raffle, and sponsor carousel.

create table if not exists public.event_state (
  id integer primary key default 1,
  view text not null default 'globe',
  ticker text not null default '',
  raffle_name text,
  raffle_number text,
  sponsors_paused boolean not null default false,
  sponsor_index integer not null default 0,
  updated_at timestamptz not null default now(),
  constraint event_state_singleton check (id = 1),
  constraint event_state_view check (view in ('globe', 'sponsors', 'raffle')),
  constraint event_state_ticker_length check (char_length(ticker) <= 120),
  constraint event_state_sponsor_index check (sponsor_index >= 0)
);

insert into public.event_state (id)
values (1)
on conflict (id) do nothing;

alter table public.event_state enable row level security;

revoke all on table public.event_state from anon, authenticated;

grant select on table public.event_state to anon, authenticated;

drop policy if exists "Public can read event state" on public.event_state;

create policy "Public can read event state"
  on public.event_state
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
      and tablename = 'event_state'
  ) then
    alter publication supabase_realtime add table public.event_state;
  end if;
end $$;
