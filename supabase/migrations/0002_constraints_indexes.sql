-- Task 4: relational constraints and baseline indexes.

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'session_exercise_id_fkey'
  ) then
    alter table "session"
      add constraint session_exercise_id_fkey
      foreign key (exercise_id)
      references exercise(id)
      on delete cascade;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'set_session_id_fkey'
  ) then
    alter table "set"
      add constraint set_session_id_fkey
      foreign key (session_id)
      references "session"(id)
      on delete cascade;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'pr_log_exercise_id_fkey'
  ) then
    alter table pr_log
      add constraint pr_log_exercise_id_fkey
      foreign key (exercise_id)
      references exercise(id)
      on delete cascade;
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'pr_log_session_id_fkey'
  ) then
    alter table pr_log
      add constraint pr_log_session_id_fkey
      foreign key (session_id)
      references "session"(id)
      on delete cascade;
  end if;
end $$;

create index if not exists idx_session_exercise_id on "session"(exercise_id);
create index if not exists idx_set_session_id on "set"(session_id);
create index if not exists idx_pr_log_exercise_id on pr_log(exercise_id);
