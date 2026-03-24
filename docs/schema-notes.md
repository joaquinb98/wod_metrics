# Schema Notes

## Migration 0001 scope

`supabase/migrations/0001_init_schema.sql` creates the baseline schema objects:

- Enum: `exercise_category` with values `weightlifting`, `gym`, `gymnastics`
- Tables: `exercise`, `session`, `set`, `pr_log`

This migration intentionally includes only core structure:

- primary keys
- column types
- defaults for IDs and timestamps

Foreign keys, delete behavior, and indexes are intentionally deferred to `0002_constraints_indexes.sql` to keep migration responsibilities aligned with the roadmap sequence.

## Migration 0004 scope

`supabase/migrations/0004_add_user_id_columns.sql` introduces ownership fields required for multi-user isolation:

- `exercise.user_id uuid`
- `session.user_id uuid`
- `pr_log.user_id uuid`

It also adds:

- foreign keys from those columns to `auth.users(id)` with `on delete cascade`
- indexes on each `user_id` column for scoped reads

These columns are introduced as nullable in `0004` so existing single-user projects can migrate safely before strict constraints are enforced.

## Migration 0005 scope

`supabase/migrations/0005_backfill_user_ids.sql` performs the transition to strict ownership:

- resolves a fallback owner from the earliest row in `auth.users`
- backfills `exercise`, then cascades ownership into `session` and `pr_log`
- validates no null ownership remains
- sets all three `user_id` columns to `not null`

If the project has existing workout rows but no auth users, the migration raises an explicit error so data is not left in a partial state.

## Table intent

- `exercise`: canonical exercise records and category
- `session`: one training session entry for an exercise/date
- `set`: line items under a session (`weight` nullable for gymnastics-style work)
- `pr_log`: immutable log of detected PR events with stored `rm_value`
