-- Apply this in Supabase SQL Editor if the leaderboard page says it cannot load.
-- RLS policies control which rows are accessible; SQL privileges also need to allow
-- the Data API roles to access the table.
grant usage on schema public to anon, authenticated;
grant select on public.maze_scores to anon, authenticated;
grant insert, update on public.maze_scores to authenticated;
