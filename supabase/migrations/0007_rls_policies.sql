-- Task A7: ownership policies for authenticated users.
-- Notes:
-- - exercise/session/pr_log are directly owned via user_id.
-- - set rows inherit ownership through their parent session.

drop policy if exists exercise_select_own on exercise;
drop policy if exists exercise_insert_own on exercise;
drop policy if exists exercise_update_own on exercise;
drop policy if exists exercise_delete_own on exercise;

create policy exercise_select_own
on exercise
for select
to authenticated
using (user_id = auth.uid());

create policy exercise_insert_own
on exercise
for insert
to authenticated
with check (user_id = auth.uid());

create policy exercise_update_own
on exercise
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy exercise_delete_own
on exercise
for delete
to authenticated
using (user_id = auth.uid());

drop policy if exists session_select_own on "session";
drop policy if exists session_insert_own on "session";
drop policy if exists session_update_own on "session";
drop policy if exists session_delete_own on "session";

create policy session_select_own
on "session"
for select
to authenticated
using (user_id = auth.uid());

create policy session_insert_own
on "session"
for insert
to authenticated
with check (user_id = auth.uid());

create policy session_update_own
on "session"
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy session_delete_own
on "session"
for delete
to authenticated
using (user_id = auth.uid());

drop policy if exists set_select_by_session_owner on "set";
drop policy if exists set_insert_by_session_owner on "set";
drop policy if exists set_update_by_session_owner on "set";
drop policy if exists set_delete_by_session_owner on "set";

create policy set_select_by_session_owner
on "set"
for select
to authenticated
using (
  exists (
    select 1
    from "session" s
    where s.id = "set".session_id
      and s.user_id = auth.uid()
  )
);

create policy set_insert_by_session_owner
on "set"
for insert
to authenticated
with check (
  exists (
    select 1
    from "session" s
    where s.id = "set".session_id
      and s.user_id = auth.uid()
  )
);

create policy set_update_by_session_owner
on "set"
for update
to authenticated
using (
  exists (
    select 1
    from "session" s
    where s.id = "set".session_id
      and s.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from "session" s
    where s.id = "set".session_id
      and s.user_id = auth.uid()
  )
);

create policy set_delete_by_session_owner
on "set"
for delete
to authenticated
using (
  exists (
    select 1
    from "session" s
    where s.id = "set".session_id
      and s.user_id = auth.uid()
  )
);

drop policy if exists pr_log_select_own on pr_log;
drop policy if exists pr_log_insert_own on pr_log;
drop policy if exists pr_log_update_own on pr_log;
drop policy if exists pr_log_delete_own on pr_log;

create policy pr_log_select_own
on pr_log
for select
to authenticated
using (user_id = auth.uid());

create policy pr_log_insert_own
on pr_log
for insert
to authenticated
with check (user_id = auth.uid());

create policy pr_log_update_own
on pr_log
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy pr_log_delete_own
on pr_log
for delete
to authenticated
using (user_id = auth.uid());
