-- Run this in the Supabase SQL Editor for your MAZE ESCAPE project.
-- Enable anonymous sign-ins in Authentication -> Providers -> Anonymous.

create table if not exists public.maze_scores (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (char_length(username) between 2 and 18),
  highest_level integer not null default 1 check (highest_level between 1 and 10000),
  best_time integer not null default 0 check (best_time >= 0),
  best_moves integer not null default 0 check (best_moves >= 0),
  updated_at timestamptz not null default now()
);

alter table public.maze_scores enable row level security;

-- SQL-created tables may need explicit Data API privileges in addition to RLS policies.
grant usage on schema public to anon, authenticated;
grant select on public.maze_scores to anon, authenticated;
grant insert, update on public.maze_scores to authenticated;

drop policy if exists "Scores are visible to everyone" on public.maze_scores;
create policy "Scores are visible to everyone"
  on public.maze_scores for select using (true);

drop policy if exists "Players can insert their own score" on public.maze_scores;
create policy "Players can insert their own score"
  on public.maze_scores for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Players can update their own score" on public.maze_scores;
create policy "Players can update their own score"
  on public.maze_scores for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists maze_scores_ranking_idx
  on public.maze_scores (highest_level desc, best_time asc);

-- Enable Supabase Realtime for live leaderboard updates.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'maze_scores'
     ) then
    alter publication supabase_realtime add table public.maze_scores;
  end if;
end $$;
