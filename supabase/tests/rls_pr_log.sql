-- RLS regression test for pr_log table.
-- Replace the UUID values before running.

begin;

set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);

do $$
declare
  user_a uuid := '00000000-0000-0000-0000-000000000001';
  user_b uuid := '00000000-0000-0000-0000-000000000002';
  exercise_id uuid := gen_random_uuid();
  session_id uuid := gen_random_uuid();
  pr_log_id uuid := gen_random_uuid();
  visible_count integer;
begin
  perform set_config('request.jwt.claim.sub', user_a::text, true);

  insert into public.exercise (id, name, category, user_id)
  values (exercise_id, 'RLS PR Exercise', 'weightlifting', user_a);

  insert into public.session (id, exercise_id, user_id, date, comment)
  values (session_id, exercise_id, user_a, current_date, null);

  insert into public.pr_log (id, exercise_id, session_id, user_id, rm_value)
  values (pr_log_id, exercise_id, session_id, user_a, 123.45);

  select count(*) into visible_count from public.pr_log where id = pr_log_id;
  if visible_count <> 1 then
    raise exception 'RLS failed: user_a cannot read own pr_log row.';
  end if;

  perform set_config('request.jwt.claim.sub', user_b::text, true);

  select count(*) into visible_count from public.pr_log where id = pr_log_id;
  if visible_count <> 0 then
    raise exception 'RLS failed: user_b can read user_a pr_log row.';
  end if;

  update public.pr_log set rm_value = 999 where id = pr_log_id;
  if found then
    raise exception 'RLS failed: user_b can update user_a pr_log row.';
  end if;

  delete from public.pr_log where id = pr_log_id;
  if found then
    raise exception 'RLS failed: user_b can delete user_a pr_log row.';
  end if;
end $$;

rollback;
