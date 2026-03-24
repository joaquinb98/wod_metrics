# Deploy Guide

## Environment setup

Set these variables in your deployment platform:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_APP_URL` (production app URL)

## Supabase checklist before release

1. Apply all SQL migrations up to `0008`.
2. Confirm `profiles` table exists.
3. Confirm `avatars` storage bucket exists and is public.
4. Confirm RLS is enabled on:
   - `exercise`
   - `session`
   - `set`
   - `pr_log`
   - `profiles`
5. Confirm RLS policies exist for ownership on all tables above.

## Smoke test after deploy

1. Sign up and log in.
2. Create an exercise.
3. Create a session with sets.
4. Open dashboard and verify charts/cards populate.
5. Open avatar menu and update profile/settings.
6. Sign out and verify protected routes redirect to `/login`.

## Multi-user verification

1. User A creates an exercise.
2. User B logs in on a separate browser profile.
3. User B cannot see User A's exercise/session/pr data.

## Failure handling

If users see empty data unexpectedly:

- verify they are logged in with the expected account
- verify `user_id` ownership values in database
- verify RLS policies and auth claims

If profile upload fails:

- verify `avatars` bucket exists
- verify storage policies for authenticated users
- verify object path format `<user_id>/...`
