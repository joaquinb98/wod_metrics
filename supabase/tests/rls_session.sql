-- RLS regression test for session and set tables.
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
  set_id uuid := gen_random_uuid();
  visible_count integer;
begin
  perform set_config('request.jwt.claim.sub', user_a::text, true);

  insert into public.exercise (id, name, category, user_id)
  values (exercise_id, 'RLS Session Exercise', 'weightlifting', user_a);

  insert into public.session (id, exercise_id, user_id, date, comment)
  values (session_id, exercise_id, user_a, current_date, 'seed');

  insert into public.set (id, session_id, reps, weight, weight_unit)
  values (set_id, session_id, 5, 100, 'kg');

  select count(*) into visible_count from public.session where id = session_id;
  if visible_count <> 1 then
    raise exception 'RLS failed: user_a cannot read own session row.';
  end if;

  select count(*) into visible_count from public.set where id = set_id;
  if visible_count <> 1 then
    raise exception 'RLS failed: user_a cannot read own set row.';
  end if;

  perform set_config('request.jwt.claim.sub', user_b::text, true);

  select count(*) into visible_count from public.session where id = session_id;
  if visible_count <> 0 then
    raise exception 'RLS failed: user_b can read user_a session row.';
  end if;

  select count(*) into visible_count from public.set where id = set_id;
  if visible_count <> 0 then
    raise exception 'RLS failed: user_b can read user_a set row.';
  end if;

  update public.session set comment = 'hacked' where id = session_id;
  if found then
    raise exception 'RLS failed: user_b can update user_a session row.';
  end if;

  delete from public.set where id = set_id;
  if found then
    raise exception 'RLS failed: user_b can delete user_a set row.';
  end if;
end $$;

rollback;
