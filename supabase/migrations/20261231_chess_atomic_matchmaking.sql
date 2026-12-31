-- Serialize random matchmaking so two simultaneous players cannot both create separate waiting rooms.
create or replace function public.find_or_create_chess_match(p_username text)
returns public.chess_rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_room public.chess_rooms;
  v_code text;
begin
  if v_user is null then
    raise exception 'You must be signed in to find a chess match.';
  end if;

  if nullif(trim(p_username), '') is null then
    raise exception 'A player name is required.';
  end if;

  -- One transaction at a time may enter the global matchmaking queue.
  perform pg_advisory_xact_lock(734921, 1);

  -- Reuse this player's existing waiting room rather than creating duplicates.
  select * into v_room
  from public.chess_rooms
  where status = 'waiting'
    and black_user_id is null
    and white_user_id = v_user
  order by created_at desc
  limit 1
  for update;

  if found then
    return v_room;
  end if;

  -- Claim the oldest available room created by another player.
  select * into v_room
  from public.chess_rooms
  where status = 'waiting'
    and black_user_id is null
    and white_user_id <> v_user
  order by created_at asc
  limit 1
  for update;

  if found then
    update public.chess_rooms
      set black_user_id = v_user,
          black_name = trim(p_username),
          status = 'active',
          updated_at = now()
      where id = v_room.id
      returning * into v_room;
    return v_room;
  end if;

  -- No opponent is queued: create one waiting room for this player.
  loop
    v_code := upper(substr(md5(random()::text || clock_timestamp()::text || v_user::text), 1, 6));
    begin
      insert into public.chess_rooms
        (code, white_user_id, white_name, fen, pgn, status)
      values
        (v_code, v_user, trim(p_username),
         'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
         '', 'waiting')
      returning * into v_room;
      exit;
    exception when unique_violation then
      -- Retry if the randomly generated room code already exists.
    end;
  end loop;

  return v_room;
end;
$$;

revoke all on function public.find_or_create_chess_match(text) from public;
grant execute on function public.find_or_create_chess_match(text) to authenticated;
