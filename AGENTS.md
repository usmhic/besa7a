# AGENTS.md

For AI coding agents, and people who want the short version.

Besa7a gets people in shape by telling them what to train and eat right now. Gym first, sports for fun;
health data is an optional extra, and everything must work without it. **Simple is the feature.**
Before adding a screen, a setting or a dependency, look for the version without it.

## Map

- `packages/core`: all decisions (`readiness.ts`, `workout.ts`, `food.ts`, `partner.ts`, `now.ts`,
  `shape.ts`), validation
  (`types.ts`) and every text of the app (`messages/`). Pure functions: no clock, no network, no storage.
- `apps/api`: `routes/`, `store.ts` with every query, `migrations/` the schema. It keeps nothing in memory that matters:
  several copies run at once.
- `apps/admin`: the admin panel, on the web only. Its words are in `src/texts/`. Its queries are in `apps/api/src/admin-store.ts`:
  totals, never what one person eats, weighs or feels, and every change writes a line in the log.
- `apps/mobile`: `app/` has the screens, `src/` the layers `parts` > `ui`, `native` > `state` > `api` > `device`,
  `health` > `domain`; each only uses the ones after it, and a test checks. `state/partner.ts` has the state and the
  outbox, without React. `native/` has the phone's own controls, one interface and one file per platform: use those
  before drawing a control. See `docs/architecture.md`.
- `deploy/`: Besa7a on a server, behind HTTPS.
- `scripts/pictures`: makes the 3D pictures of exercises and dishes. A new one needs its picture, showing no
  ingredient that the dish does not have: people have allergies.

## Commands

```bash
pnpm install && pnpm db:up     # PostgreSQL in Docker
pnpm dev:api                   # :4000, after cp apps/api/.env.example apps/api/.env
pnpm dev:app                   # Expo, after cp apps/mobile/.env.example apps/mobile/.env
pnpm dev:admin                 # the admin panel, :5174/admin/
pnpm check                     # format, types, tests: what CI runs (needs the database)
pnpm screenshots               # walks through a running, seeded copy and retakes the pictures
```

## Rules

- A new rule in `core` needs a test, a reason the user can read, and a line in `docs/how-it-decides.md`.
- Never plan less food because someone moved less, slept badly or missed a workout. Keep the calorie
  floors, the adults-only check and the medical note.
- Compare people with their own usual values, never with others. Missing data is not zero.
- Every text exists in `en`, `fr`, `es` and `ar`; the compiler checks. Look at the Arabic layout, and at a tablet and a phone on its side.
- Days are `YYYY-MM-DD` strings on the user's calendar. Never derive them from the server's clock.
- Read-only health access, daily totals only. Never log health data or tokens.
- Never edit a migration that is on `main`; add one.
- Never edit `apps/mobile/ios` or `android`: they are generated from `app.json`.
- No GPL or non-commercial dependencies: the project is also sold under a commercial licence.
- Conventional Commits. Pull requests go to `main`. Update `CHANGELOG.md` for what users notice.
