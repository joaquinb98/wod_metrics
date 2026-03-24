-- OAuth migration: app_users table for status, role, provider tracking.
-- Links to auth.users (Supabase Auth handles OAuth; we sync app-level fields here).

create type app_user_status as enum ('pending', 'approved', 'rejected');
create type app_user_role as enum ('user', 'admin');

create table if not exists app_users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text,
  provider text not null,
  provider_id text not null,
  role app_user_role not null default 'user',
  status app_user_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists idx_app_users_provider_provider_id
  on app_users(provider, provider_id);

create index if not exists idx_app_users_status on app_users(status);
create index if not exists idx_app_users_role on app_users(role);

create or replace function set_app_users_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_app_users_updated_at on app_users;
create trigger trg_app_users_updated_at
  before update on app_users
  for each row execute function set_app_users_updated_at();

alter table app_users enable row level security;

-- Users can read their own row (for status/role checks in middleware).
create policy app_users_select_own on app_users
  for select to authenticated using (id = auth.uid());

-- Allow insert for own row (used by auth callback when creating new user).
create policy app_users_insert_own on app_users
  for insert to authenticated with check (id = auth.uid());

-- Admins can select all (for admin dashboard).
create policy app_users_select_admin on app_users
  for select to authenticated
  using (
    (select role from app_users where id = auth.uid()) = 'admin'
  );

-- Admins can update status/role of other users.
create policy app_users_update_admin on app_users
  for update to authenticated
  using ((select role from app_users where id = auth.uid()) = 'admin')
  with check (true);

comment on table app_users is 'App-level user metadata (status, role) synced from OAuth providers.';
