-- Task A6: backfill ownership columns before enforcing NOT NULL.
-- Strategy:
-- 1) Resolve a single owner from the earliest auth user.
-- 2) Fill null ownership values across exercise/session/pr_log.
-- 3) Enforce NOT NULL constraints.

do $$
declare
  fallback_owner_id uuid;
  has_missing_owner_rows boolean;
begin
  select exists (
    select 1 from exercise where user_id is null
    union all
    select 1 from "session" where user_id is null
    union all
    select 1 from pr_log where user_id is null
  )
  into has_missing_owner_rows;

  if not has_missing_owner_rows then
    alter table exercise alter column user_id set not null;
    alter table "session" alter column user_id set not null;
    alter table pr_log alter column user_id set not null;
    return;
  end if;

  select id
  into fallback_owner_id
  from auth.users
  order by created_at asc
  limit 1;

  if fallback_owner_id is null then
    raise exception
      'Backfill failed: auth.users is empty. Create one account first, then run this migration again.';
  end if;

  update exercise
  set user_id = fallback_owner_id
  where user_id is null;

  update "session" as s
  set user_id = e.user_id
  from exercise as e
  where s.user_id is null
    and s.exercise_id = e.id;

  update pr_log as p
  set user_id = s.user_id
  from "session" as s
  where p.user_id is null
    and p.session_id = s.id;

  if exists (select 1 from exercise where user_id is null) then
    raise exception 'Backfill failed: exercise still has rows with null user_id.';
  end if;

  if exists (select 1 from "session" where user_id is null) then
    raise exception 'Backfill failed: session still has rows with null user_id.';
  end if;

  if exists (select 1 from pr_log where user_id is null) then
    raise exception 'Backfill failed: pr_log still has rows with null user_id.';
  end if;

  alter table exercise alter column user_id set not null;
  alter table "session" alter column user_id set not null;
  alter table pr_log alter column user_id set not null;
end $$;
