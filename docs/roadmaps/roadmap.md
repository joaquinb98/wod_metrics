# ROADMAP

Execute tasks strictly in order. Each task is scoped to a 30-90 minute implementation window and is written to be directly executable.  
Every task includes exact file targets, SQL requirement, and a concrete testable outcome.  
If a task creates a file that already exists, treat it as "modify existing file".  
Do not skip dependencies.

## [x] Task 1 — Initialize Next.js + TypeScript + Tailwind project
- **Category:** Frontend UI
- **Objective:** Create the base app shell using the required stack.
- **Files to create/modify:**
  - `package.json`
  - `next.config.ts`
  - `tsconfig.json`
  - `postcss.config.js`
  - `tailwind.config.ts`
  - `.gitignore`
  - `.env.example`
  - `src/app/layout.tsx`
  - `src/app/page.tsx`
  - `src/app/globals.css`
- **SQL changes required:** No
- **Testable after completion:** `npm run dev` starts successfully and `/` renders a basic page with Tailwind styles applied.

## [x] Task 2 — Add Supabase client configuration (server + browser)
- **Category:** Backend Logic
- **Objective:** Establish reusable Supabase clients for server-side and client-side calls.
- **Files to create/modify:**
  - `.env.example` (add Supabase keys)
  - `src/lib/supabase/server.ts`
  - `src/lib/supabase/client.ts`
  - `src/lib/env.ts`
- **SQL changes required:** No
- **Testable after completion:** A temporary server action can instantiate a Supabase client without runtime config errors.

## [x] Task 3 — Create initial SQL migration with enums and tables
- **Category:** Database
- **Objective:** Create schema objects for `exercise`, `session`, `set`, `pr_log` exactly as designed.
- **Files to create/modify:**
  - `supabase/migrations/0001_init_schema.sql`
  - `docs/schema-notes.md`
- **SQL changes required:** Yes
- **Testable after completion:** Running the migration creates all four tables, constraints, and category enum successfully.

## [x] Task 4 — Add foreign keys, delete behavior, and core indexes
- **Category:** Database
- **Objective:** Ensure relational integrity and baseline query performance.
- **Files to create/modify:**
  - `supabase/migrations/0002_constraints_indexes.sql`
- **SQL changes required:** Yes
- **Testable after completion:** FK constraints enforce valid references; indexes exist for `session.exercise_id`, `set.session_id`, `pr_log.exercise_id`.

## [x] Task 5 — Generate typed DB interfaces for app usage
- **Category:** Backend Logic
- **Objective:** Add strongly-typed database row/insert/update types.
- **Files to create/modify:**
  - `src/types/database.ts`
  - `src/types/domain.ts`
- **SQL changes required:** No
- **Testable after completion:** TypeScript catches invalid field names/types when building insert/update payloads.

## [x] Task 6 — Build Exercise repository (data access layer)
- **Category:** Backend Logic
- **Objective:** Implement DB functions for exercise CRUD operations.
- **Files to create/modify:**
  - `src/server/repositories/exercise-repo.ts`
  - `src/server/errors.ts`
- **SQL changes required:** No
- **Testable after completion:** Repository functions create/read/update/delete exercises against Supabase with typed responses.

## [x] Task 7 — Build Session repository (session + sets persistence)
- **Category:** Backend Logic
- **Objective:** Implement persistence for sessions and their sets.
- **Files to create/modify:**
  - `src/server/repositories/session-repo.ts`
  - `src/server/repositories/set-repo.ts`
- **SQL changes required:** No
- **Testable after completion:** Can create one session and multiple related sets in a single transactional flow.

## [x] Task 8 — Create reusable validation schemas for forms and API
- **Category:** Backend Logic
- **Objective:** Centralize validation for exercises, sessions, sets.
- **Files to create/modify:**
  - `src/lib/validation/exercise.ts`
  - `src/lib/validation/session.ts`
  - `src/lib/validation/common.ts`
- **SQL changes required:** No
- **Testable after completion:** Invalid payloads (negative reps, empty name, invalid category) fail before DB calls.

## [x] Task 9 — Implement 1RM formula abstraction module
- **Category:** Metrics/PR Logic
- **Objective:** Encapsulate formula logic behind one interface with Epley default.
- **Files to create/modify:**
  - `src/lib/metrics/formulas.ts`
  - `src/lib/metrics/types.ts`
- **SQL changes required:** No
- **Testable after completion:** Weighted set returns expected Epley 1RM; gymnastics set (null weight) is ignored safely.

## [x] Task 10 — Implement session metric calculators (daily max + volume + reps)
- **Category:** Metrics/PR Logic
- **Objective:** Compute per-session metrics from set arrays.
- **Files to create/modify:**
  - `src/lib/metrics/session-metrics.ts`
- **SQL changes required:** No
- **Testable after completion:** Given fixture sets, outputs correct daily max 1RM, total reps, and volume.

## [x] Task 11 — Implement PR detection service
- **Category:** Metrics/PR Logic
- **Objective:** Compare session daily max against historical max and decide PR status.
- **Files to create/modify:**
  - `src/server/services/pr-detector.ts`
  - `src/server/repositories/pr-log-repo.ts`
- **SQL changes required:** No
- **Testable after completion:** New higher daily max creates PR decision; lower/equal max does not.

## [x] Task 12 — Implement deterministic PR recalculation service
- **Category:** Metrics/PR Logic
- **Objective:** Rebuild PR log history for an exercise after edits/deletes.
- **Files to create/modify:**
  - `src/server/services/pr-recalculation.ts`
- **SQL changes required:** No
- **Testable after completion:** Recalculation from full history produces stable identical PR log on repeated runs.

## [x] Task 13 — Wire exercise CRUD server actions
- **Category:** Backend Logic
- **Objective:** Expose validated exercise CRUD operations to UI.
- **Files to create/modify:**
  - `src/app/actions/exercise-actions.ts`
  - `src/app/actions/action-result.ts`
- **SQL changes required:** No
- **Testable after completion:** UI can call actions and receives consistent success/error payloads.

## [x] Task 14 — Wire session create action with metrics + PR write
- **Category:** Backend Logic
- **Objective:** On session save, persist session/sets, compute metrics, and update PR log.
- **Files to create/modify:**
  - `src/app/actions/session-create-action.ts`
  - `src/server/services/session-create-service.ts`
- **SQL changes required:** No
- **Testable after completion:** Creating a weighted session writes sets and PR log when daily max beats history.

## [x] Task 15 — Wire session edit action with full PR recalculation
- **Category:** Backend Logic
- **Objective:** Ensure edits trigger deterministic PR correction.
- **Files to create/modify:**
  - `src/app/actions/session-update-action.ts`
  - `src/server/services/session-update-service.ts`
- **SQL changes required:** No
- **Testable after completion:** Editing sets updates metrics and adjusts historical PR markers correctly.

## [x] Task 16 — Wire session delete action with PR recalculation
- **Category:** Backend Logic
- **Objective:** Keep PR history valid when deleting past sessions.
- **Files to create/modify:**
  - `src/app/actions/session-delete-action.ts`
  - `src/server/services/session-delete-service.ts`
- **SQL changes required:** No
- **Testable after completion:** Deleting a historical PR session recomputes downstream PR log correctly.

## [x] Task 17 — Add app shell navigation and route scaffold
- **Category:** Frontend UI
- **Objective:** Create stable navigation for Dashboard, Exercises, Session Entry.
- **Files to create/modify:**
  - `src/app/layout.tsx`
  - `src/components/layout/nav.tsx`
  - `src/app/dashboard/page.tsx`
  - `src/app/exercises/page.tsx`
  - `src/app/sessions/new/page.tsx`
- **SQL changes required:** No
- **Testable after completion:** User can navigate across all core routes without 404s.

## [x] Task 18 — Build exercise list + create form UI
- **Category:** Frontend UI
- **Objective:** Render exercises and allow creating a new exercise.
- **Files to create/modify:**
  - `src/app/exercises/page.tsx`
  - `src/components/exercises/exercise-list.tsx`
  - `src/components/exercises/exercise-create-form.tsx`
- **SQL changes required:** No
- **Testable after completion:** New exercise appears in list immediately after submit.

## [x] Task 19 — Build exercise edit/delete UI actions
- **Category:** Frontend UI
- **Objective:** Complete exercise management with inline edits and delete confirmation.
- **Files to create/modify:**
  - `src/components/exercises/exercise-row.tsx`
  - `src/components/exercises/exercise-edit-form.tsx`
  - `src/components/ui/confirm-dialog.tsx`
- **SQL changes required:** No
- **Testable after completion:** Exercise can be renamed/category-updated and deleted with confirmation.

## [x] Task 20 — Build session entry form (date + dynamic sets + comment)
- **Category:** Frontend UI
- **Objective:** Implement low-friction session input UX.
- **Files to create/modify:**
  - `src/app/sessions/new/page.tsx`
  - `src/components/sessions/session-form.tsx`
  - `src/components/sessions/set-row-input.tsx`
- **SQL changes required:** No
- **Testable after completion:** User can add/remove set rows and submit a valid session payload.

## [x] Task 21 — Add category-aware set input behavior
- **Category:** Frontend UI
- **Objective:** Make weight field required for weighted categories and optional/hidden for gymnastics.
- **Files to create/modify:**
  - `src/components/sessions/session-form.tsx`
  - `src/components/sessions/set-row-input.tsx`
  - `src/lib/ui/exercise-category-rules.ts`
- **SQL changes required:** No
- **Testable after completion:** Gymnastics sessions submit with null weight; weighted sessions require numeric weight.

## [x] Task 22 — Build session history list per exercise
- **Category:** Frontend UI
- **Objective:** Display past sessions for selected exercise.
- **Files to create/modify:**
  - `src/app/exercises/[exerciseId]/page.tsx`
  - `src/components/sessions/session-history-list.tsx`
  - `src/server/queries/exercise-history-query.ts`
- **SQL changes required:** No
- **Testable after completion:** Exercise detail page shows dated session entries in descending order.

## [x] Task 23 — Build session edit UI
- **Category:** Frontend UI
- **Objective:** Enable editing existing session sets/comment/date.
- **Files to create/modify:**
  - `src/app/sessions/[sessionId]/edit/page.tsx`
  - `src/components/sessions/session-edit-form.tsx`
- **SQL changes required:** No
- **Testable after completion:** Edited session persists and reflected values reload correctly.

## [x] Task 24 — Build session delete UI
- **Category:** Frontend UI
- **Objective:** Allow safe session deletion with confirmation.
- **Files to create/modify:**
  - `src/components/sessions/session-delete-button.tsx`
  - `src/components/ui/confirm-dialog.tsx`
- **SQL changes required:** No
- **Testable after completion:** Session is removed from history and PR state updates after deletion.

## [x] Task 24.1 — Preselect exercise when adding session from exercise history
- **Category:** Frontend UI
- **Objective:** When user is on an exercise detail page and clicks "Add session", prefill `/sessions/new` with that exercise selected.
- **Files to create/modify:**
  - `src/app/exercises/[exerciseId]/page.tsx` (append exercise id in add-session link query)
  - `src/app/sessions/new/page.tsx` (read query param and pass initial selected exercise)
  - `src/components/sessions/session-form.tsx` (support initial selected exercise id)
- **SQL changes required:** No
- **Testable after completion:** From `/exercises/[exerciseId]`, clicking "Add session" opens `/sessions/new` with the matching exercise preselected by default.

## [x] Task 25 — Add metrics unit tests (formula and session calculations)
- **Category:** Metrics/PR Logic
- **Objective:** Lock metric correctness with deterministic tests.
- **Files to create/modify:**
  - `vitest.config.ts`
  - `src/lib/metrics/formulas.test.ts`
  - `src/lib/metrics/session-metrics.test.ts`
- **SQL changes required:** No
- **Testable after completion:** Test suite verifies Epley calculation, daily max, volume, and gymnastics reps behavior.

## [x] Task 26 — Add PR logic tests (detect + recalc flows)
- **Category:** Metrics/PR Logic
- **Objective:** Verify PR correctness for create/edit/delete sequences.
- **Files to create/modify:**
  - `src/server/services/pr-detector.test.ts`
  - `src/server/services/pr-recalculation.test.ts`
  - `src/test/fixtures/session-sequences.ts`
- **SQL changes required:** No
- **Testable after completion:** Tests confirm deterministic PR history across sequence mutations.

## [x] Task 27 — Create dashboard aggregate query layer
- **Category:** Backend Logic
- **Objective:** Build queries for monthly volume, sessions/month, latest PRs, most-trained, inactive exercises.
- **Files to create/modify:**
  - `src/server/queries/dashboard-query.ts`
  - `src/server/queries/volume-query.ts`
- **SQL changes required:** No
- **Testable after completion:** Query functions return expected aggregate structures from seeded data.

## [x] Task 28 — Build dashboard summary cards UI
- **Category:** Dashboard/Chart Tasks
- **Objective:** Render non-chart dashboard widgets from aggregate query data.
- **Files to create/modify:**
  - `src/app/dashboard/page.tsx`
  - `src/components/dashboard/summary-cards.tsx`
  - `src/components/dashboard/latest-pr-list.tsx`
  - `src/components/dashboard/inactive-exercises.tsx`
- **SQL changes required:** No
- **Testable after completion:** Dashboard displays all required summary widgets with real values.

## [x] Task 29 — Build monthly volume and sessions charts
- **Category:** Dashboard/Chart Tasks
- **Objective:** Add Recharts bar/line charts for volume and session count trends.
- **Files to create/modify:**
  - `src/components/charts/monthly-volume-chart.tsx`
  - `src/components/charts/monthly-sessions-chart.tsx`
  - `src/components/charts/chart-theme.ts`
- **SQL changes required:** No
- **Testable after completion:** Charts render with monthly aggregates and proper axis labels.

## [x] Task 30 — Build per-exercise progress chart with PR markers
- **Category:** Dashboard/Chart Tasks
- **Objective:** Show daily max trend line with highlighted PR points and raw data points visible.
- **Files to create/modify:**
  - `src/components/charts/exercise-progress-chart.tsx`
  - `src/server/queries/exercise-progress-query.ts`
  - `src/app/exercises/[exerciseId]/page.tsx`
- **SQL changes required:** No
- **Testable after completion:** Exercise page chart highlights PR sessions and displays chronological daily max values.

## [x] Task 30.1 — Show set details when clicking progress markers
- **Category:** Dashboard/Chart Tasks
- **Objective:** Allow users to click a progress marker and inspect the underlying set details (reps + weight) for that session.
- **Files to create/modify:**
  - `src/components/charts/exercise-progress-chart.tsx` (marker click handler + selected state)
  - `src/server/queries/exercise-progress-query.ts` (include per-session set details for chart points)
  - `src/components/sessions/session-set-details.tsx` (render selected session set details)
  - `src/app/exercises/[exerciseId]/page.tsx` (place detail panel under chart)
- **SQL changes required:** No
- **Testable after completion:** Clicking any progress point opens a details panel showing each set with reps and weight for that session.

## MVP Validation and Release Readiness

## [x] Task 33 — Add web app manifest and icons
- **Category:** PWA Task
- **Objective:** Make app installable with base manifest metadata and icons.
- **Files to create/modify:**
  - `public/icons/icon-192.png`
  - `public/icons/icon-512.png`
  - `src/app/manifest.ts`
  - `src/app/layout.tsx` (metadata linkage if needed)
- **SQL changes required:** No
- **Testable after completion:** Browser install prompt appears and app installs with correct name/icon.

## [x] Task 34 — Add service worker registration and offline shell
- **Category:** PWA Task
- **Objective:** Cache core shell/routes so app opens offline at least to navigation shell.
- **Files to create/modify:**
  - `public/sw.js`
  - `src/components/pwa/register-sw.tsx`
  - `src/app/layout.tsx`
- **SQL changes required:** No
- **Testable after completion:** After one online visit, app shell loads with network disabled.

## [x]Task 34.1 — Apply dark SaaS dashboard visual redesign
- **Category:** Frontend UI
- **Objective:** Restyle the dashboard and shared surfaces using `images/style_reference.png` as the visual reference.
- **Files to create/modify:**
  - `src/app/layout.tsx`
  - `src/app/dashboard/page.tsx`
  - `src/components/dashboard/summary-cards.tsx`
  - `src/components/dashboard/latest-pr-list.tsx`
  - `src/components/dashboard/inactive-exercises.tsx`
  - `src/components/charts/chart-theme.ts`
  - `src/app/globals.css`
- **Design requirements:**
  - Dark theme UI with deep navy/charcoal gradient background
  - Soft card surfaces, subtle elevation, rounded corners (12-16px)
  - Minimalistic layout, no heavy borders
  - Soft glow accents on key metrics and subtle (not harsh) shadows
  - Thin line icons and circular progress indicators where applicable
  - Muted typography (light gray on dark)
  - Accent color system:
    - Green for positive metrics
    - Yellow for secondary metrics
    - Blue for neutral metrics
    - Red for alerts
- **SQL changes required:** No
- **Testable after completion:** Dashboard follows the dark visual language from the reference with consistent spacing, color hierarchy, and readable contrast across cards/charts.

## [x] Task 34.2 — Support weight input in lb and kg while keeping charts in kg
- **Category:** Frontend UI
- **Objective:** Let users enter weighted sets in either pounds (`lb`) or kilos (`kg`), converting and storing chart-facing metrics in `kg` for consistent trend visualization.
- **Files to create/modify:**
  - `src/components/sessions/set-row-input.tsx` (unit selector + parsing)
  - `src/components/sessions/session-form.tsx` (propagate selected unit per set/form state)
  - `src/lib/metrics/session-metrics.ts` (normalize incoming set weight to `kg` before calculations)
  - `src/server/queries/exercise-progress-query.ts` (ensure chart payload remains `kg`)
  - `src/components/charts/exercise-progress-chart.tsx` (keep labels/tooltips in `kg`)
- **SQL changes required:** No
- **Testable after completion:** User can log weighted sets in `lb` or `kg`, and all charts continue displaying values exclusively in `kg`.

## [x] Task 34.3 — Make `WOD Metrics` the dashboard nav entry
- **Category:** Frontend UI
- **Objective:** Remove the separate `Dashboard` tab and use `WOD Metrics` as the primary dashboard navigation label.
- **Files to create/modify:**
  - `src/components/layout/nav.tsx` (remove `Dashboard` item, ensure brand label routes to dashboard)
  - `src/app/page.tsx` (redirect root or render dashboard content via dashboard route strategy)
  - `src/app/dashboard/page.tsx` (keep as canonical dashboard view)
- **SQL changes required:** No
- **Testable after completion:** Clicking `WOD Metrics` opens the dashboard view, no separate `Dashboard` tab is shown in the nav, and there is no empty home tab experience.

## [x] Task 34.4 — Add training calendar heatmap to dashboard
- **Category:** Frontend UI
- **Objective:** Add a calendar section to the dashboard that highlights trained days, using stronger color intensity for higher training volume, and supports click-through to that day’s session details.
- **Files to create/modify:**
  - `src/app/dashboard/page.tsx` (place new calendar section)
  - `src/components/dashboard/training-calendar-heatmap.tsx` (calendar UI + intensity legend)
  - `src/server/queries/dashboard-query.ts` (daily volume aggregation for calendar cells)
  - `src/lib/metrics/session-metrics.ts` (shared volume helpers if needed)
  - `src/app/sessions/[sessionId]/page.tsx` (ensure target session detail route exists/works)
- **SQL changes required:** No
- **Testable after completion:** Dashboard shows a calendar with trained days color-coded by daily volume intensity, and clicking a day opens the corresponding session detail view for that date.

## [x] Task 34.5 — Add circular chart for exercises trained
- **Category:** Dashboard/Chart Tasks
- **Objective:** Display a circular graph on the dashboard showing training distribution across exercises.
- **Files to create/modify:**
  - `src/components/charts/exercises-trained-donut.tsx`
  - `src/server/queries/dashboard-query.ts` (aggregate sessions or volume per exercise for chart segments)
  - `src/app/dashboard/page.tsx` (place chart section in dashboard layout)
  - `src/components/charts/chart-theme.ts` (segment palette tuned to dashboard dark/light themes)
- **Aggregation rule:** Any exercise contributing less than 5% of total share should be grouped into an `Others` segment.
- **SQL changes required:** No
- **Testable after completion:** Dashboard renders a donut/pie chart where segments show exercise training share, and all segments below 5% are combined into `Others`.

## Task 35 — Add end-to-end smoke tests for core flows
- **Category:** Backend Logic
- **Objective:** Validate full MVP journey (exercise CRUD, session CRUD, PR visibility, export).
- **Files to create/modify:**
  - `playwright.config.ts`
  - `e2e/exercise-crud.spec.ts`
  - `e2e/session-pr-flow.spec.ts`
  - `e2e/export.spec.ts`
- **SQL changes required:** No
- **Testable after completion:** E2E suite passes for happy-path MVP user journey.

## Task 36 — Performance pass for save/dashboard targets
- **Category:** Backend Logic
- **Objective:** Profile and optimize session-save and dashboard query latency.
- **Files to create/modify:**
  - `src/server/queries/dashboard-query.ts`
  - `src/server/services/session-create-service.ts`
  - `docs/perf-notes.md`
- **SQL changes required:** Optional (only if index tuning is needed)
- **Testable after completion:** Session save and dashboard load meet target timings in local/prod-like run.

## Task 37 — Production deployment configuration (Vercel + Supabase)
- **Category:** Backend Logic
- **Objective:** Make deployment reproducible with clear env and runbook.
- **Files to create/modify:**
  - `.env.example`
  - `README.md`
  - `docs/deploy.md`
- **SQL changes required:** No
- **Testable after completion:** App deploys successfully; production URL runs core paths and export endpoint.

## Future Improvements


## Task 31 — Implement CSV export endpoint
- **Category:** CSV Export Task
- **Objective:** Implement `/api/export` producing full dataset CSV with required columns.
- **Files to create/modify:**
  - `src/app/api/export/route.ts`
  - `src/server/queries/export-query.ts`
  - `src/lib/csv/export-csv.ts`
- **SQL changes required:** No
- **Testable after completion:** Hitting `/api/export` downloads CSV containing exercise name, date, reps, weight, estimated 1RM, comment.

## Task 32 — Add dashboard/export integration action
- **Category:** Frontend UI
- **Objective:** Provide direct UI trigger for CSV download.
- **Files to create/modify:**
  - `src/components/dashboard/export-button.tsx`
  - `src/app/dashboard/page.tsx`
- **SQL changes required:** No
- **Testable after completion:** Clicking export button starts CSV file download from `/api/export`.

---

## MVP Completion Checklist

- [ ] All database migrations apply cleanly from zero (`0001`, `0002`)
- [ ] Exercise CRUD fully working in UI and server actions
- [ ] Session create/edit/delete fully working with multi-set support
- [ ] Weighted vs gymnastics behavior handled correctly (nullable weight logic)
- [ ] 1RM, daily max, reps, and volume calculations validated by tests
- [ ] PR detection and deterministic PR recalculation validated by tests
- [ ] Dashboard summary widgets complete and populated from live data
- [ ] Per-exercise progress chart shows raw points + PR markers
- [ ] `/api/export` returns correct CSV columns and downloadable file
- [ ] PWA install works (manifest + icons)
- [ ] Offline shell behavior works after first load
- [ ] E2E smoke tests pass for MVP core journey
- [ ] Deployment docs are complete and production deployment succeeds
