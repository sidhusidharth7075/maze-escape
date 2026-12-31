-- Chess leaderboard: Elo rating + match record, updated once per finished room.
create table if not exists public.chess_player_stats (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  rating integer not null default 1000,
  wins integer not null default 0,
  losses integer not null default 0,
  draws integer not null default 0,
  games integer not null default 0,
  updated_at timestamptz not null default now()
);
create index if not exists chess_player_stats_rank_idx
  on public.chess_player_stats(rating desc, wins desc, games desc);

create table if not exists public.chess_match_results (
  room_id uuid primary key references public.chess_rooms(id) on delete cascade,
  white_user_id uuid not null references auth.users(id) on delete cascade,
  black_user_id uuid not null references auth.users(id) on delete cascade,
  outcome text not null check(outcome in ('white','black','draw')),
  processed_at timestamptz not null default now()
);

alter table public.chess_player_stats enable row level security;
grant select on public.chess_player_stats to anon, authenticated;
drop policy if exists "Chess leaderboard is public" on public.chess_player_stats;
create policy "Chess leaderboard is public" on public.chess_player_stats for select using (true);

create or replace function public.apply_chess_room_result()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_outcome text;
  v_white_rating integer;
  v_black_rating integer;
  v_white_score numeric;
  v_black_score numeric;
  v_white_expected numeric;
  v_black_expected numeric;
begin
  if new.status <> 'finished' or old.status = 'finished'
     or new.black_user_id is null or new.result is null then
    return new;
  end if;

  if new.result = 'Draw' or new.result ilike 'Draw —%' then
    v_outcome := 'draw';
  elsif new.result ilike 'White wins%' or new.result = new.black_name || ' resigned' then
    v_outcome := 'white';
  elsif new.result ilike 'Black wins%' or new.result = new.white_name || ' resigned' then
    v_outcome := 'black';
  else
    -- Do not award rating for unrecognized/custom result text.
    return new;
  end if;

  insert into public.chess_match_results(room_id,white_user_id,black_user_id,outcome)
  values(new.id,new.white_user_id,new.black_user_id,v_outcome)
  on conflict(room_id) do nothing;
  if not found then return new; end if;

  -- Ensure rows exist, then lock both in a stable order before calculating Elo.
  insert into public.chess_player_stats(user_id,username)
  values(new.white_user_id,new.white_name),(new.black_user_id,coalesce(new.black_name,'Player'))
  on conflict(user_id) do nothing;

  perform 1 from public.chess_player_stats
  where user_id in (new.white_user_id,new.black_user_id)
  order by user_id
  for update;

  select rating into v_white_rating from public.chess_player_stats where user_id=new.white_user_id;
  select rating into v_black_rating from public.chess_player_stats where user_id=new.black_user_id;

  v_white_expected := 1.0/(1.0+power(10.0,(v_black_rating-v_white_rating)/400.0));
  v_black_expected := 1.0-v_white_expected;
  v_white_score := case v_outcome when 'white' then 1.0 when 'draw' then 0.5 else 0.0 end;
  v_black_score := 1.0-v_white_score;

  update public.chess_player_stats set
    username=new.white_name,
    rating=greatest(100,round(v_white_rating+32*(v_white_score-v_white_expected))::integer),
    wins=wins+case when v_outcome='white' then 1 else 0 end,
    losses=losses+case when v_outcome='black' then 1 else 0 end,
    draws=draws+case when v_outcome='draw' then 1 else 0 end,
    games=games+1,updated_at=now()
  where user_id=new.white_user_id;

  update public.chess_player_stats set
    username=coalesce(new.black_name,'Player'),
    rating=greatest(100,round(v_black_rating+32*(v_black_score-v_black_expected))::integer),
    wins=wins+case when v_outcome='black' then 1 else 0 end,
    losses=losses+case when v_outcome='white' then 1 else 0 end,
    draws=draws+case when v_outcome='draw' then 1 else 0 end,
    games=games+1,updated_at=now()
  where user_id=new.black_user_id;

  return new;
end;
$$;

drop trigger if exists chess_room_result_leaderboard on public.chess_rooms;
create trigger chess_room_result_leaderboard
after update of status,result on public.chess_rooms
for each row execute function public.apply_chess_room_result();
