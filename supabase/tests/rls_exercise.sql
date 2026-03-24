-- RLS regression test for exercise table.
-- Replace the UUID values before running.

begin;

-- Test identities
-- user_a should own inserted rows, user_b should not see/modify them.
set local role authenticated;
select set_config('request.jwt.claim.role', 'authenticated', true);

do $$
declare
  user_a uuid := '00000000-0000-0000-0000-000000000001';
  user_b uuid := '00000000-0000-0000-0000-000000000002';
  exercise_id uuid := gen_random_uuid();
  visible_count integer;
begin
  perform set_config('request.jwt.claim.sub', user_a::text, true);

  insert into public.exercise (id, name, category, user_id)
  values (exercise_id, 'RLS Exercise A', 'weightlifting', user_a);

  select count(*) into visible_count from public.exercise where id = exercise_id;
  if visible_count <> 1 then
    raise exception 'RLS failed: user_a cannot read own exercise row.';
  end if;

  perform set_config('request.jwt.claim.sub', user_b::text, true);

  select count(*) into visible_count from public.exercise where id = exercise_id;
  if visible_count <> 0 then
    raise exception 'RLS failed: user_b can read user_a exercise row.';
  end if;

  update public.exercise set name = 'Hacked' where id = exercise_id;
  if found then
    raise exception 'RLS failed: user_b can update user_a exercise row.';
  end if;

  delete from public.exercise where id = exercise_id;
  if found then
    raise exception 'RLS failed: user_b can delete user_a exercise row.';
  end if;
end $$;

rollback;
