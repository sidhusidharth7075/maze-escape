-- Multi-game platform migration.
-- Run once in Supabase SQL Editor AFTER backing up the project.
-- Existing auth.users and maze_scores records are preserved.

create table if not exists public.games (
  id text primary key,
  name text not null,
  slug text not null unique,
  description text not null default '',
  status text not null default 'coming_soon'
    check (status in ('available', 'coming_soon', 'maintenance')),
  created_at timestamptz not null default now()
);

insert into public.games (id, name, slug, description, status)
values
  ('maze-escape', 'Maze Escape', 'maze-escape', 'Find the key and escape the maze.', 'available'),
  ('chaos-arena', 'Chaos Arena', 'chaos-arena', 'Physics party challenges for up to four players.', 'coming_soon')
on conflict (id) do update set
  name = excluded.name,
  slug = excluded.slug,
  description = excluded.description;

create table if not exists public.game_scores (
  game_id text not null references public.games(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  username text not null check (char_length(username) between 2 and 18),
  score bigint not null default 0,
  highest_level integer not null default 0 check (highest_level between 0 and 10000),
  best_time integer not null default 0 check (best_time >= 0),
  best_moves integer not null default 0 check (best_moves >= 0),
  wins integer not null default 0 check (wins >= 0),
  metadata jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (game_id, user_id)
);

alter table public.games enable row level security;
alter table public.game_scores enable row level security;
grant usage on schema public to anon, authenticated;
grant select on public.games to anon, authenticated;
grant select on public.game_scores to anon, authenticated;
grant insert, update on public.game_scores to authenticated;

drop policy if exists "Games are visible to everyone" on public.games;
create policy "Games are visible to everyone"
  on public.games for select using (true);

drop policy if exists "Game scores are visible to everyone" on public.game_scores;
create policy "Game scores are visible to everyone"
  on public.game_scores for select using (true);

drop policy if exists "Players can insert their own game scores" on public.game_scores;
create policy "Players can insert their own game scores"
  on public.game_scores for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Players can update their own game scores" on public.game_scores;
create policy "Players can update their own game scores"
  on public.game_scores for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists game_scores_maze_ranking_idx
  on public.game_scores (game_id, highest_level desc, best_time asc);
create index if not exists game_scores_points_ranking_idx
  on public.game_scores (game_id, score desc, wins desc);

-- Migrate existing Maze Escape records without deleting the original table.
insert into public.game_scores (
  game_id, user_id, username, score, highest_level,
  best_time, best_moves, updated_at
)
select
  'maze-escape', user_id, username, highest_level, highest_level,
  best_time, best_moves, updated_at
from public.maze_scores
on conflict (game_id, user_id) do update set
  username = excluded.username,
  score = greatest(public.game_scores.score, excluded.score),
  highest_level = greatest(public.game_scores.highest_level, excluded.highest_level),
  best_time = case
    when excluded.highest_level > public.game_scores.highest_level then excluded.best_time
    when excluded.highest_level = public.game_scores.highest_level
      and (public.game_scores.best_time = 0 or excluded.best_time < public.game_scores.best_time)
      then excluded.best_time
    else public.game_scores.best_time
  end,
  best_moves = case
    when excluded.highest_level >= public.game_scores.highest_level then excluded.best_moves
    else public.game_scores.best_moves
  end,
  updated_at = greatest(public.game_scores.updated_at, excluded.updated_at);

-- Enable realtime for the new shared leaderboard table.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'game_scores'
     ) then
    alter publication supabase_realtime add table public.game_scores;
  end if;
end $$;
