-- Store player display names independently of game scores.
create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(username) between 2 and 18),
  updated_at timestamptz not null default now()
);

create unique index if not exists player_profiles_username_lower_uidx
  on public.player_profiles (lower(username));

alter table public.player_profiles enable row level security;
grant select on public.player_profiles to anon, authenticated;
grant insert, update on public.player_profiles to authenticated;

drop policy if exists "Player names are visible to everyone" on public.player_profiles;
create policy "Player names are visible to everyone"
  on public.player_profiles for select using (true);

drop policy if exists "Players can insert their own profile" on public.player_profiles;
create policy "Players can insert their own profile"
  on public.player_profiles for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Players can update their own profile" on public.player_profiles;
create policy "Players can update their own profile"
  on public.player_profiles for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Backfill names already stored in game scores.
insert into public.player_profiles (user_id, username, updated_at)
select distinct on (user_id) user_id, username, updated_at
from public.game_scores
order by user_id, updated_at desc
on conflict (user_id) do nothing;
