# WOD Metrics

Workout tracking app built with Next.js + Supabase.

## Current feature set

- Authenticated multi-user app with Supabase Auth.
- Row-level security (RLS) enforced for owned workout data.
- Profile/settings management with `profiles` table + avatar upload.
- Dashboard metrics/charts, exercise CRUD, and session logging flows.
- Default exercises seeded from `data/default-exercises.csv` for every new user on first sign-in.

## Local development

1. Install dependencies:
   - `npm install`
2. Configure environment:
   - copy `.env.example` to `.env.local`
   - fill in Supabase project values
3. Start dev server:
   - `npm run dev`

## Required environment variables

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_APP_URL` (for auth redirect URLs, usually `http://localhost:3000`)

## Auth + multi-user rollout order

Run migrations in order:

1. `0001_init_schema.sql`
2. `0002_constraints_indexes.sql`
3. `0003_set_weight_unit.sql`
4. `0004_add_user_id_columns.sql`
5. `0005_backfill_user_ids.sql`
6. `0006_enable_rls.sql`
7. `0007_rls_policies.sql`
8. `0008_profiles_table.sql`
9. `0009_app_users.sql`
10. `0010_fix_app_users_rls_recursion.sql`

See [Auth Guide](docs/auth/auth.md) for OAuth setup, Google Console, Supabase integration, and approved users workflow.

## Tests

- Unit tests: `npm test`
- E2E tests: `npm run test:e2e`
- E2E test listing only: `npm run test:e2e -- --list`

### E2E env vars

Set these before running E2E:

- `E2E_USER_A_EMAIL`
- `E2E_USER_A_PASSWORD`
- `E2E_USER_B_EMAIL`
- `E2E_USER_B_PASSWORD`
- optional: `E2E_BASE_URL` (default `http://127.0.0.1:3000`)

Playwright specs:

- `e2e/auth.spec.ts`
- `e2e/multi-user-isolation.spec.ts`

RLS SQL regression tests:

- `supabase/tests/rls_exercise.sql`
- `supabase/tests/rls_session.sql`
- `supabase/tests/rls_pr_log.sql`

## Documentation index (`docs/`)

- Product scope: [docs/scope.md](docs/scope.md)
- Product/design notes: [docs/design.md](docs/design.md)
- Main implementation roadmap: [docs/roadmaps/roadmap.md](docs/roadmaps/roadmap.md)
- Auth + multi-user roadmap: [docs/roadmaps/roadmap-auth.md](docs/roadmaps/roadmap-auth.md)
- Schema evolution notes: [docs/schema-notes.md](docs/schema-notes.md)
- Auth guide (OAuth, Google, Supabase, approved users): [docs/auth/auth.md](docs/auth/auth.md)
- Deployment checklist: [docs/deploy.md](docs/deploy.md)
