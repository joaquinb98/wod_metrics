-- Task A5: add ownership columns for multi-user partitioning.
-- Columns are introduced nullable first; 0005 performs data backfill and adds NOT NULL.

alter table exercise
add column if not exists user_id uuid;

alter table "session"
add column if not exists user_id uuid;

alter table pr_log
add column if not exists user_id uuid;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'exercise_user_id_fkey'
  ) then
    alter table exercise
      add constraint exercise_user_id_fkey
      foreign key (user_id)
      references auth.users(id)
      on delete cascade;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'session_user_id_fkey'
  ) then
    alter table "session"
      add constraint session_user_id_fkey
      foreign key (user_id)
      references auth.users(id)
      on delete cascade;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'pr_log_user_id_fkey'
  ) then
    alter table pr_log
      add constraint pr_log_user_id_fkey
      foreign key (user_id)
      references auth.users(id)
      on delete cascade;
  end if;
end $$;

create index if not exists idx_exercise_user_id on exercise(user_id);
create index if not exists idx_session_user_id on "session"(user_id);
create index if not exists idx_pr_log_user_id on pr_log(user_id);
