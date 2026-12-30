# MAZE ESCAPE — Version 1 Product Requirements

**Status:** Approved baseline  
**Scope:** Basic gaming website  
**Accounts:** Guest only  
**Appearance:** Dark theme  
**Social features:** Deferred

## 1. Product goal

Deliver a polished, responsive browser gaming website where players enter using a guest identity, play the 3D maze game, retain their identity and game records on the same browser, and compete on a shared global leaderboard.

V1 focuses on one game. It is not a social network, multiplayer platform, or multi-game portal.

## 2. V1 functional requirements

### Website and navigation
| ID | Requirement | Priority | Acceptance criteria |
|---|---|---|---|
| WEB-01 | Dark responsive layout | P0 | Usable on desktop, tablet and mobile. |
| WEB-02 | Home screen | P0 | Explains the game and links to Play and Leaderboard. |
| WEB-03 | Game screen | P0 | Shows player name, maze, HUD, controls and restart. |
| WEB-04 | Global leaderboard | P0 | Shows top 50 with loading, empty and error states. |
| WEB-05 | Help/instructions | P1 | Explains movement, key and exit objective. |
| WEB-06 | Navigation | P0 | Home, game and leaderboard navigation works without blank screens. |
| WEB-07 | Accessibility basics | P1 | Labeled controls, visible keyboard focus and readable contrast. |

### Guest identity and returning players
| ID | Requirement | Priority | Acceptance criteria |
|---|---|---|---|
| ID-01 | Guest entry | P0 | Enter with a display name; no email or password. |
| ID-02 | Stable identity | P0 | Supabase anonymous auth supplies a UUID distinct from the display name. |
| ID-03 | Persistent session | P0 | Supabase restores the anonymous session in the same browser. |
| ID-04 | Remember display name | P0 | Restore the chosen name on a later visit in the same browser. |
| ID-05 | Returning-player flow | P0 | Valid session plus saved name shows welcome-back/continue instead of asking for a new identity. |
| ID-06 | Change display name | P1 | Player can update their public name after validation. |
| ID-07 | Sign out/reset | P1 | Player can intentionally sign out and start a new guest identity with a warning. |
| ID-08 | Name validation | P0 | Trim whitespace; allow 2–18 characters; reject blank/unsafe input. |
| ID-09 | Frontend key safety | P0 | Use only project URL and publishable/anon key; never a secret/service-role key. |

#### Identity and cookie policy
- Do not use a homemade cookie as the authoritative player identity.
- Use Supabase Auth's persistent session storage and refresh handling as the source of identity. The current browser client persists its session in browser storage; this is not a server-set HttpOnly cookie.
- The display name is a preference/public label, not proof of identity. The database user UUID is the identity key.
- A player is recognized in the same browser profile while the Supabase session and browser data remain available.
- Clearing site data, private browsing or changing devices can lose an anonymous identity. V1 must explain this and must not promise cross-device recovery.
- Do not add tracking cookies in V1. If analytics or optional cookies are added later, provide an appropriate privacy notice and consent flow where required.

### Maze game
| ID | Requirement | Priority | Acceptance criteria |
|---|---|---|---|
| GAME-01 | Procedural maze | P0 | Each new run/level produces a valid connected maze. |
| GAME-02 | Key and exit objective | P0 | Find the golden key before the exit can be used. |
| GAME-03 | Keyboard movement | P0 | WASD and arrows work; holding repeats and releasing stops. |
| GAME-04 | Collision | P0 | Player cannot pass through walls or leave the maze. |
| GAME-05 | Mobile controls | P0 | Touch directional controls work. |
| GAME-06 | Timer and moves | P0 | Track elapsed time and successful moves. |
| GAME-07 | Restart | P0 | Fresh run resets timer, moves and key state. |
| GAME-08 | Level progression | P0 | Completing the exit advances to the next level. |
| GAME-09 | Results | P0 | Completion shows level, time and moves and submits the result. |
| GAME-10 | Pause/resume | P1 | Timer and movement stop while paused. |
| GAME-11 | Audio settings | P2 | Music and sound effects can be muted/adjusted. |
| GAME-12 | Fullscreen | P2 | Player can enter and exit fullscreen. |

### Global leaderboard and records
| ID | Requirement | Priority | Acceptance criteria |
|---|---|---|---|
| SCORE-01 | Submit result | P0 | Completed-level result is submitted for authenticated guest UUID. |
| SCORE-02 | One score row per player | P0 | Score row is keyed by auth UUID, not username. |
| SCORE-03 | Personal best | P0 | Lower level never overwrites higher level; same-level best time retains its associated moves. |
| SCORE-04 | Global top 50 | P0 | Public leaderboard returns at most 50 players. |
| SCORE-05 | Ranking | P0 | Highest level descending, then best time ascending. |
| SCORE-06 | Data states | P0 | Loading, empty, error and retry states are visible. |
| SCORE-07 | Public display name | P0 | Show display names without exposing auth UUIDs or private account data. |
| SCORE-08 | Basic abuse controls | P1 | Validate score values and restrict writes to the authenticated owner. |
| SCORE-09 | Server-verified scoring | P2 | Before competitive launch, validate runs in a trusted backend/Edge Function; browser-submitted scores alone are not cheat-proof. |

V1 ranking: highest completed level first, then lowest recorded completion time. Further tie-breakers and daily/weekly categories are deferred.

### Privacy, security and reliability
- Publish a concise privacy notice explaining guest identity, public leaderboard names, stored scores and retention.
- Provide a sign-out/reset flow and explain anonymous identity loss.
- Provide a support/contact route before public launch.
- Keep secret API keys out of frontend code and Git.
- Apply Row Level Security to score writes.
- Validate usernames and score fields.
- Show recoverable errors; authentication or database errors must not cause a blank screen.
- Collect only the guest ID, display name and gameplay score data needed for V1.
- No social messaging, friend requests, public chat or user-to-user contact in V1.

## 3. Explicitly out of scope for V1

- Email/password registration and account recovery.
- Friends, follows, chat, messaging and player challenges.
- Multiplayer or real-time races.
- Daily, weekly or monthly leaderboard tabs.
- Multiple games or a game marketplace.
- Purchases, ads, subscriptions or paid currency.
- Public user-generated profile content.
- Guaranteed cross-device guest recovery.
- Complex admin console.
- Competitive anti-cheat guarantees without server-side run verification.

## 4. Data model

The existing public.maze_scores table is the V1 score record:
| Column | Type | Purpose |
|---|---|---|
| user_id | UUID primary key, references auth.users | Stable guest identity |
| username | text | Public display name |
| highest_level | integer | Highest completed level |
| best_time | integer | Best time associated with stored level |
| best_moves | integer | Moves associated with that best time |
| updated_at | timestamptz | Last score update |

Use the existing table for V1. Add separate profile/history tables only through documented SQL migrations when those features are approved.

### Security policies
- Public read access is limited to leaderboard fields.
- Authenticated anonymous users can insert/update only the row whose user_id equals auth.uid().
- Never expose email, auth metadata or tokens in leaderboard queries.
- RLS is required but does not prove that a submitted score is legitimate.

## 5. Non-functional requirements

| Area | Requirement |
|---|---|
| Performance | Keep the initial page responsive; load game assets when needed. |
| Compatibility | Current Chrome, Edge, Firefox and Safari; keyboard and touch input. |
| Responsive design | Usable on phone, tablet and desktop. |
| Reliability | Loading, empty, error and retry states for network operations. |
| Security | RLS, publishable-key-only frontend configuration and validated input. |
| Cost | Free-tier services and open-source dependencies; monitor quotas. |
| Maintainability | TypeScript, reusable components and documented SQL/env setup. |
| Privacy | Collect only data required for guest identity and game scores. |

## 6. Implementation plan

### Milestone 0 — Stabilize baseline
1. Run npm run build in Codespaces and fix all TypeScript/build errors.
2. Verify game load, movement, key, exit and restart.
3. Verify Supabase URL and publishable key are configured in .env.local.
4. Verify anonymous sign-in is enabled and supabase/schema.sql ran successfully.
5. Confirm .env.local is ignored by Git.

**Exit criteria:** Clean production build and successful guest session creation.

### Milestone 1 — Remember returning guest
1. On app startup, call supabase.auth.getSession().
2. Load the saved display name.
3. If session and saved name exist, show welcome-back with Play and Change Name.
4. If a session exists but no name is saved, ask for a name without creating another anonymous user.
5. If no session exists, show guest entry and call signInAnonymously() once.
6. Add sign-out/reset with a warning that anonymous identity can be lost.
7. Use Supabase user UUID as identity, never username.

**Exit criteria:** Refresh/reopen the same browser restores the same guest identity and name.

### Milestone 2 — Reliable gameplay loop
1. Verify keyboard repeat and release behavior.
2. Verify mobile directional controls.
3. Add pause/resume and pause timer/movement correctly.
4. Verify restart and next-level reset.
5. Add a clear results panel and handle score submission errors without interrupting play.

**Exit criteria:** Player can complete and restart multiple levels without UI/state errors.

### Milestone 3 — Global leaderboard
1. Verify RLS policies and public SELECT behavior.
2. Submit completed-level results only.
3. Ensure best level and best time/moves update consistently.
4. Add loading, empty, error and retry states.
5. Test with two separate browser profiles/guest identities.

**Exit criteria:** Two independent guest identities can submit scores and see both in the shared leaderboard.

### Milestone 4 — Privacy and launch readiness
1. Add Privacy and Terms pages.
2. Add account reset/sign-out UX.
3. Add contact/support route.
4. Review accessibility, mobile layout and keyboard focus.
5. Review Supabase usage and free-tier quotas.
6. Document production environment variables and deployment setup.

**Exit criteria:** Public beta checklist complete; no secret credentials committed.

## 7. Manual test checklist

- [ ] New browser profile can enter as a guest.
- [ ] Invalid/empty/too-short/too-long username is rejected.
- [ ] Valid username is saved.
- [ ] Refresh restores same name and Supabase guest UUID.
- [ ] Returning player is not silently assigned a new guest UUID.
- [ ] Sign-out/reset shows a clear confirmation.
- [ ] WASD and arrow keys work; holding/releasing behaves correctly.
- [ ] Walls block movement.
- [ ] Key must be collected before exit completes the level.
- [ ] Timer and moves are accurate.
- [ ] Restart resets the run.
- [ ] Completing a level submits one valid result.
- [ ] Leaderboard loads, sorts and displays empty/error states.
- [ ] A second browser profile appears as a distinct player.
- [ ] .env.local is not tracked or committed.
- [ ] npm run build passes.

## 8. Future roadmap (not V1)

- Registered accounts and secure guest-to-account upgrade.
- Friends and social features.
- Daily/weekly challenges.
- Achievements and cosmetics.
- Multiplayer races.
- Additional games.
- Server-verified scoring and stronger anti-cheat.
- Admin/moderation dashboard.
