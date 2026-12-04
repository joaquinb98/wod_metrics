-- Manual running log (v1): run sessions + optional km splits.
-- Separate from strength session/set so pace/distance/HR stay first-class.

create type run_type as enum ('outdoor', 'indoor', 'intervals');

create table if not exists run_session (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  run_type run_type not null default 'outdoor',
  distance_m double precision not null check (distance_m > 0),
  duration_sec integer not null check (duration_sec > 0),
  elev_gain_m double precision check (elev_gain_m is null or elev_gain_m >= 0),
  avg_hr integer check (avg_hr is null or (avg_hr > 0 and avg_hr <= 250)),
  max_hr integer check (max_hr is null or (max_hr > 0 and max_hr <= 250)),
  calories integer check (calories is null or calories >= 0),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists run_split (
  id uuid primary key default gen_random_uuid(),
  run_session_id uuid not null references run_session(id) on delete cascade,
  split_index integer not null check (split_index >= 1),
  distance_m double precision not null check (distance_m > 0),
  duration_sec integer not null check (duration_sec > 0),
  avg_hr integer check (avg_hr is null or (avg_hr > 0 and avg_hr <= 250)),
  created_at timestamptz not null default now(),
  unique (run_session_id, split_index)
);

create index if not exists run_session_user_id_date_idx
  on run_session (user_id, date desc, created_at desc);

create index if not exists run_split_run_session_id_idx
  on run_split (run_session_id, split_index);

alter table run_session enable row level security;
alter table run_split enable row level security;

drop policy if exists run_session_select_own on run_session;
drop policy if exists run_session_insert_own on run_session;
drop policy if exists run_session_update_own on run_session;
drop policy if exists run_session_delete_own on run_session;

create policy run_session_select_own
on run_session for select to authenticated
using (user_id = auth.uid());

create policy run_session_insert_own
on run_session for insert to authenticated
with check (user_id = auth.uid());

create policy run_session_update_own
on run_session for update to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy run_session_delete_own
on run_session for delete to authenticated
using (user_id = auth.uid());

drop policy if exists run_split_select_by_run_owner on run_split;
drop policy if exists run_split_insert_by_run_owner on run_split;
drop policy if exists run_split_update_by_run_owner on run_split;
drop policy if exists run_split_delete_by_run_owner on run_split;

create policy run_split_select_by_run_owner
on run_split for select to authenticated
using (
  exists (
    select 1 from run_session r
    where r.id = run_split.run_session_id
      and r.user_id = auth.uid()
  )
);

create policy run_split_insert_by_run_owner
on run_split for insert to authenticated
with check (
  exists (
    select 1 from run_session r
    where r.id = run_split.run_session_id
      and r.user_id = auth.uid()
  )
);

create policy run_split_update_by_run_owner
on run_split for update to authenticated
using (
  exists (
    select 1 from run_session r
    where r.id = run_split.run_session_id
      and r.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from run_session r
    where r.id = run_split.run_session_id
      and r.user_id = auth.uid()
  )
);

create policy run_split_delete_by_run_owner
on run_split for delete to authenticated
using (
  exists (
    select 1 from run_session r
    where r.id = run_split.run_session_id
      and r.user_id = auth.uid()
  )
);
