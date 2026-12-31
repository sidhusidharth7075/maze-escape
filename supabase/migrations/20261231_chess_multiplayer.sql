create table if not exists public.chess_rooms (
 id uuid primary key default gen_random_uuid(),
 code text not null unique check (code ~ '^[A-Z0-9]{6}$'),
 white_user_id uuid not null references auth.users(id) on delete cascade,
 black_user_id uuid references auth.users(id) on delete set null,
 white_name text not null, black_name text, fen text not null, pgn text not null default '',
 status text not null default 'waiting' check(status in ('waiting','active','finished')),
 result text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(black_user_id is null or black_user_id <> white_user_id)
);
create index if not exists chess_rooms_waiting_idx on public.chess_rooms(created_at) where status='waiting' and black_user_id is null;
alter table public.chess_rooms enable row level security;
grant select,insert,update on public.chess_rooms to authenticated;
drop policy if exists "View available chess rooms" on public.chess_rooms;
create policy "View available chess rooms" on public.chess_rooms for select to authenticated using(status='waiting' or auth.uid()=white_user_id or auth.uid()=black_user_id);
drop policy if exists "Create own chess rooms" on public.chess_rooms;
create policy "Create own chess rooms" on public.chess_rooms for insert to authenticated with check(auth.uid()=white_user_id);
drop policy if exists "Participants update chess rooms" on public.chess_rooms;
create policy "Participants update chess rooms" on public.chess_rooms for update to authenticated
 using(auth.uid()=white_user_id or auth.uid()=black_user_id or (status='waiting' and black_user_id is null))
 with check(auth.uid()=white_user_id or auth.uid()=black_user_id);
do $$ begin alter publication supabase_realtime add table public.chess_rooms; exception when duplicate_object then null; end $$;
