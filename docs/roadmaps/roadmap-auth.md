# ROADMAP — Auth + Multi-User

Execute tasks strictly in order.  
Goal: move from single-user behavior to secure multi-user behavior with Supabase Auth + RLS.

---

## Task A1 — Add auth env + config baseline
- **Category:** Auth Foundation
- **Objective:** Ensure all required auth environment values are documented and validated.
- **Files to create/modify:**
  - `.env.example`
  - `src/lib/env.ts`
- **SQL changes required:** No
- **Testable after completion:** Missing auth env values fail fast with clear runtime errors.

## Task A2 — Add auth-aware Supabase helpers
- **Category:** Auth Foundation
- **Objective:** Provide reusable server/browser clients for auth session reads and updates.
- **Files to create/modify:**
  - `src/lib/supabase/server.ts`
  - `src/lib/supabase/client.ts`
  - `src/lib/auth/session.ts`
- **SQL changes required:** No
- **Testable after completion:** Server code can reliably read current user session.

## Task A3 — Create auth pages (login/sign-up/sign-out)
- **Category:** Frontend UI
- **Objective:** Add minimal auth UI for email/password auth.
- **Files to create/modify:**
  - `src/app/(auth)/login/page.tsx`
  - `src/app/(auth)/signup/page.tsx`
  - `src/app/actions/auth-actions.ts`
  - `src/components/auth/auth-form.tsx`
- **SQL changes required:** No
- **Testable after completion:** User can sign up, log in, and sign out.

## Task A4 — Add auth guard middleware
- **Category:** Auth Foundation
- **Objective:** Redirect unauthenticated users from app routes to login.
- **Files to create/modify:**
  - `middleware.ts`
  - `src/lib/auth/routes.ts`
- **SQL changes required:** No
- **Testable after completion:** Protected routes require login; auth routes remain public.

## Task A5 — Add `user_id` to core tables
- **Category:** Database
- **Objective:** Introduce ownership columns for multi-user data partitioning.
- **Files to create/modify:**
  - `supabase/migrations/0004_add_user_id_columns.sql`
  - `docs/schema-notes.md`
- **SQL changes required:** Yes
- **Testable after completion:** `exercise`, `session`, `pr_log` include `user_id uuid not null` with FK to `auth.users(id)`.

## Task A6 — Backfill existing rows safely
- **Category:** Database
- **Objective:** Provide migration strategy for existing data before enforcing strict constraints.
- **Files to create/modify:**
  - `supabase/migrations/0005_backfill_user_ids.sql`
  - `docs/auth/auth.md`
- **SQL changes required:** Yes
- **Testable after completion:** Existing rows have valid `user_id` values and schema remains consistent.

## Task A7 — Enable RLS and ownership policies
- **Category:** Database
- **Objective:** Enforce row-level security so users can access only their own data.
- **Files to create/modify:**
  - `supabase/migrations/0006_enable_rls.sql`
  - `supabase/migrations/0007_rls_policies.sql`
- **SQL changes required:** Yes
- **Testable after completion:** Direct queries with anon/auth tokens only return current user rows.

## Task A8 — Update database TypeScript types
- **Category:** Backend Logic
- **Objective:** Reflect new `user_id` columns and auth-related constraints in app types.
- **Files to create/modify:**
  - `src/types/database.ts`
  - `src/types/domain.ts`
- **SQL changes required:** No
- **Testable after completion:** TypeScript enforces user ownership fields in inserts/queries.

## Task A9 — Scope repositories by current user
- **Category:** Backend Logic
- **Objective:** Ensure all repository reads/writes are user-scoped.
- **Files to create/modify:**
  - `src/server/repositories/exercise-repo.ts`
  - `src/server/repositories/session-repo.ts`
  - `src/server/repositories/set-repo.ts`
  - `src/server/repositories/pr-log-repo.ts`
  - `src/server/errors.ts`
- **SQL changes required:** No
- **Testable after completion:** Cross-user records are never returned or mutated in repository APIs.

## Task A10 — Propagate user context through services/actions
- **Category:** Backend Logic
- **Objective:** Ensure all server actions/services operate in authenticated user context.
- **Files to create/modify:**
  - `src/app/actions/*.ts`
  - `src/server/services/*.ts`
  - `src/app/actions/action-result.ts`
- **SQL changes required:** No
- **Testable after completion:** Unauthenticated actions fail cleanly; authenticated actions operate only on own data.

## Task A11 — Add auth state in app shell
- **Category:** Frontend UI
- **Objective:** Show signed-in user state and sign-out affordance in navigation.
- **Files to create/modify:**
  - `src/components/layout/nav.tsx`
  - `src/components/layout/user-menu.tsx`
  - `src/app/layout.tsx`
- **SQL changes required:** No
- **Testable after completion:** Nav displays current user email and supports sign out.

## Task A12 — User onboarding empty state
- **Category:** Frontend UI
- **Objective:** Improve first-run UX for newly signed-in users with no data.
- **Files to create/modify:**
  - `src/app/dashboard/page.tsx`
  - `src/components/dashboard/empty-state.tsx`
- **SQL changes required:** No
- **Testable after completion:** New users see clear onboarding guidance instead of blank widgets.

## Task A12.1 — User settings and profile management
- **Category:** Frontend UI + Backend Logic + Database
- **Objective:** Add a SaaS-style user avatar menu in the navbar and a responsive settings page to manage profile details (username, display name, avatar).
- **Files to create/modify:**
  - `supabase/migrations/0008_profiles_table.sql`
  - `src/components/layout/nav.tsx`
  - `src/components/layout/user-menu.tsx`
  - `src/app/settings/page.tsx`
  - `src/components/settings/profile-settings-form.tsx`
  - `src/app/actions/profile-actions.ts`
  - `src/server/repositories/profile-repo.ts`
  - `src/types/database.ts`
- **SQL changes required:** Yes
- **Implementation notes:**
  - Navbar top-right shows rounded avatar circle with subtle shadow.
  - Avatar displays `avatar_url` image when available, otherwise user initials.
  - Clicking avatar opens dropdown menu: `Profile`, `Settings`, `Sign out`.
  - Settings page includes editable `username`, editable `display_name`, avatar upload with preview, and `Save changes`.
  - Persist profile data in `profiles` table with schema:
    - `id uuid primary key` (same value as `auth.users.id`)
    - `username text` (unique, indexed)
    - `display_name text`
    - `avatar_url text`
  - Use Supabase storage for avatar upload and save resulting public URL in `avatar_url`.
  - Use server actions/repository methods for loading/updating profile data.
  - Handle loading, success, and error states in form UX.
  - Keep styling modern/minimal, responsive, and production-ready without heavy UI libraries.
- **Testable after completion:** Authenticated users can open avatar menu, access settings, update username/display name/avatar, and immediately see updated avatar/initials in navbar.

## Task A13 — Add auth + isolation integration tests
- **Category:** Testing
- **Objective:** Verify auth flow and data isolation between two users.
- **Files to create/modify:**
  - `e2e/auth.spec.ts`
  - `e2e/multi-user-isolation.spec.ts`
  - `playwright.config.ts`
- **SQL changes required:** No
- **Testable after completion:** Tests prove one user cannot read/edit/delete another user’s data.

## Task A14 — Add RLS policy regression tests
- **Category:** Testing
- **Objective:** Validate RLS behavior at DB boundary for all core tables.
- **Files to create/modify:**
  - `supabase/tests/rls_exercise.sql`
  - `supabase/tests/rls_session.sql`
  - `supabase/tests/rls_pr_log.sql`
- **SQL changes required:** Yes (test SQL)
- **Testable after completion:** Policy tests pass for allow/deny scenarios.

## Task A15 — Deployment and ops auth checklist
- **Category:** Docs/Operations
- **Objective:** Make auth rollout repeatable and safe across environments.
- **Files to create/modify:**
  - `README.md`
  - `docs/deploy.md`
  - `docs/auth/auth.md`
- **SQL changes required:** No
- **Testable after completion:** New environment can be bootstrapped with auth + RLS correctly enabled.

---

## Auth Rollout Completion Checklist

- [ ] Users can sign up, log in, and sign out
- [ ] All app data rows have `user_id` ownership
- [ ] RLS is enabled for all user-owned tables
- [ ] Repositories/actions/services are fully user-scoped
- [ ] Cross-user access is blocked in E2E and policy tests
- [ ] Navigation shows user state and supports sign out
- [ ] Docs cover migration, rollback, and deployment steps
