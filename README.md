# MAZE ESCAPE — Multi-Game Arcade

A browser-based gaming platform built with React, TypeScript and Vite. Players use one account to access multiple games, with separate progress and leaderboards for each game.

## Platform direction

The project is evolving from a standalone maze game into a multi-game arcade:

- One shared email/password account for the platform.
- A game library where players select a game.
- A dedicated interface and leaderboard for each game.
- Separate progress and score records per game.
- A shared player identity across games.

The current playable games are **Maze Escape** and **Sudoku**. Chaos Arena is listed as a future game and is not yet integrated as a playable game.

## Current features

### Platform and accounts
- Email/password registration and sign-in through Supabase Auth.
- Persistent Supabase browser sessions for automatic returning-player login.
- Shared game library and game selection.
- Responsive dark-themed interface.
- GitHub Codespaces cloud development workflow.

### Maze Escape
- Top-down 3D maze gameplay.
- Procedurally generated maze, wall collision, golden key and exit.
- WASD and arrow-key controls.
- Mouse dragging to move through the maze.
- Mobile directional controls.
- Timer, move counter, restart and level progression.
- Per-game global leaderboard ranked by highest completed level, then best time.

### Sudoku
- Classic 9×9 Sudoku interface.
- Select cells and enter numbers using the number controls.
- Highlights related rows, columns and 3×3 boxes.
- Conflict highlighting, timer, mistake counter and selected-cell hint.
- Progressive level and difficulty-tier prototype.
- Separate Sudoku leaderboard using level, wins and completion time.

> Sudoku level generation is currently a prototype based on a fixed puzzle and clue removal. It is not yet a production-quality puzzle generator with verified unique solutions. Puzzle variety, difficulty calibration and robust validation are future work.

## Technology

- React + TypeScript
- Vite
- Three.js (Maze Escape)
- Supabase Auth and PostgreSQL
- Supabase Row Level Security (RLS) and Realtime
- GitHub Codespaces

## Database architecture

Supabase manages player authentication in `auth.users`. The platform uses:

- `games` — game catalogue and availability.
- `game_scores` — per-player, per-game leaderboard and progress records. The composite key is `(game_id, user_id)`.
- `maze_scores` — legacy Maze Escape score table retained after migration.

The multi-game migration copies existing Maze Escape scores into `game_scores`; it does not remove the legacy table.

### Supabase migrations

Run migrations in order in the Supabase SQL Editor:

1. If setting up a new project, first run `supabase/schema.sql` to establish the original Maze Escape schema.
2. Run [multi-game platform migration](supabase/migrations/20261230_multi_game_platform.sql).
3. Run [Sudoku game registration migration](supabase/migrations/20261230_add_sudoku.sql).

If the multi-game migration has already been run successfully, do not rerun it unnecessarily. Keep a database backup before applying schema changes. Confirm RLS is enabled on both `games` and `game_scores`.

## Supabase setup

1. Create a project at https://supabase.com/dashboard.
2. In Authentication settings, enable the Email provider and configure email confirmation as desired.
3. In SQL Editor, apply the migrations above in order.
4. In Project Settings → API, copy the Project URL and publishable key (or legacy anon key).
5. Create `.env.local` in the repository root:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

6. Restart the Vite development server after changing environment variables.
7. Configure the same public environment variables in your hosting provider when deploying.

Never put a Supabase secret or service-role key in frontend code. Do not commit `.env.local`; ensure it is ignored by Git.

## Run in GitHub Codespaces

1. Open this repository in GitHub Codespaces.
2. Pull the latest changes:

```bash
git pull origin main
```

3. Install dependencies if needed:

```bash
npm install
```

4. Start the development server:

```bash
npm run dev
```

5. Open the forwarded Vite port (usually 5173).
6. Check the production build:

```bash
npm run build
```

## Leaderboard rules

- Each game has its own leaderboard, filtered by `game_id`.
- Maze Escape ranks by highest completed level, then fastest time.
- Sudoku ranks by highest completed level, then total wins, then fastest time.
- Scores are submitted by the authenticated browser session and protected by RLS ownership policies.
- Client-submitted scores are not cheat-proof. Server-side validation is required before a competitive public launch.

## Known limitations and next steps

- Chaos Arena is a planned game, not yet playable or connected to its own leaderboard.
- Sudoku needs a proper puzzle catalogue or generator with uniqueness checks and better difficulty calibration.
- Sudoku progress and leaderboard persistence should be tested with multiple accounts and devices.
- Add server-side score validation, password reset, account deletion and production monitoring before public launch.
- A combined all-games leaderboard can be added later if a fair cross-game scoring model is defined; individual game leaderboards remain the primary ranking system.

## Cost policy

Use open-source packages and free-tier services where possible. Monitor free-tier quotas. Do not enable paid billing or upgrade resources without an explicit decision.
