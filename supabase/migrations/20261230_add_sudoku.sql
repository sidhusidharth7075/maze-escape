-- Register Sudoku as a playable game in the shared game library.
insert into public.games (id, name, slug, description, status)
values ('sudoku', 'Sudoku', 'sudoku', 'Classic 9×9 number logic puzzle.', 'available')
on conflict (id) do update set
  name = excluded.name,
  slug = excluded.slug,
  description = excluded.description,
  status = excluded.status;
