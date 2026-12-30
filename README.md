# MAZE ESCAPE

A browser-based top-down 3D maze puzzle game built with React, TypeScript, Vite and Three.js.

## Product direction — Version 1

MAZE ESCAPE V1 is a **basic, dark-themed gaming website** focused on one polished maze game, email/password accounts, returning-player progress across devices, and a shared global leaderboard. Social features are deferred.

The approved requirements, acceptance criteria, implementation milestones and manual test checklist are in [docs/PRODUCT_REQUIREMENTS_V1.md](docs/PRODUCT_REQUIREMENTS_V1.md).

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
3. Run npm run dev and open forwarded port 5173.
4. Run npm run build to check the production build.

## Enable the global leaderboard (free Supabase tier)
1. Create a free project at https://supabase.com/dashboard.
2. In Authentication → Providers, enable Anonymous Sign-Ins.
3. In SQL Editor, run the contents of supabase/schema.sql.
4. In Project Settings → API Keys, copy the Project URL and publishable key. Never use a secret key in the browser.
5. Create .env.local in the repository root:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

6. Restart Vite (Ctrl+C, then npm run dev) so Vite loads the environment variables.
7. Set the same public environment variables in your hosting service when deploying.

.env.local must never be committed. Confirm it is ignored by Git.

## Accounts and privacy
- Players register with an email address, player name and password (minimum 8 characters in the app).
- Returning players sign in with the same email and password to recover their saved maze progress across devices.
- Supabase may require email confirmation. Configure the Supabase Auth email templates and allowed redirect URLs for your deployment.
- Existing anonymous guest sessions can be upgraded to email/password accounts in place, preserving the same auth UUID and associated score/progress row.
- Never use a Supabase secret/service-role key in frontend code.
- Configure password reset and account deletion flows before a public production launch.

## Score rules
- The public leaderboard shows up to 50 players.
- Ranking is by highest completed level, then fastest recorded time.
- Row Level Security restricts score writes to the authenticated owner.
- Browser-submitted scores are not cheat-proof. Server-side score verification is a future requirement before competitive launch.

## Cost policy
Use open-source packages and free-tier services only. Monitor free-tier quotas and do not enable paid billing or upgrade resources without an explicit decision.
