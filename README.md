# MAZE ESCAPE

A browser-based top-down 3D maze puzzle game built with React, TypeScript, Vite and Three.js.

## Current features
- Procedurally generated 3D mazes with wall collision
- Cute player character, golden key and locked exit
- Continuous WASD / arrow-key movement while holding a key
- Timer, move counter, restart and level progression
- Guest player name entry (no password)
- Global leaderboard integration using Supabase anonymous authentication and PostgreSQL
- Responsive mobile directional controls
- GitHub Codespaces cloud development

## Run in GitHub Codespaces
1. Open this repository in GitHub Codespaces.
2. Wait for npm install to finish (or run it manually).
3. Run `npm run dev` and open forwarded port 5173.
4. Run `npm run build` to check the production build.

## Enable the global leaderboard (free Supabase tier)
The game can be played without Supabase, but a real shared global leaderboard requires a Supabase project.

1. Create a free project at https://supabase.com/dashboard.
2. In **Authentication → Providers**, enable **Anonymous Sign-Ins**.
3. Open **SQL Editor**, paste and run the contents of `supabase/schema.sql`.
4. Open **Project Settings → API** (or the Connect dialog) and copy the Project URL and the publishable/anon key. Never use a `service_role` or secret key in the browser.
5. In GitHub Codespaces, create `.env.local` in the repository root with:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

6. Restart Vite (`Ctrl+C`, then `npm run dev`) so Vite loads the environment variables.
7. Redeploy/restart the app with the same two public environment variables set in the hosting service when you deploy.

`.env.local` is ignored by Git and must never be committed. `.env.example` is a safe template.

## Guest identity and score rules
- A player chooses a display name before entering the maze.
- Supabase creates an anonymous auth identity; its browser session persists on that device.
- On level completion, the app submits the player's best reached level and the best time/moves for that level.
- The public leaderboard shows the top 50, sorted by highest level and then fastest time.
- Without Supabase configuration, the game remains playable, but scores cannot be shared globally.

## Security note
This is a prototype leaderboard. Row-level security ensures players can only write rows for their own anonymous auth user ID, but score values are still submitted by the browser and can be manipulated by a determined user. Before a competitive public launch, move score validation to a Supabase Edge Function or trusted server and add rate limits / anti-cheat checks.

## Roadmap
- More maze mechanics: switches, doors, traps
- Profile customization and achievements
- Verified server-side score submissions
- Optional multiplayer race mode

## Cost policy
Use open-source packages and free-tier services only. Do not enable paid billing or upgrade resources.