-- Fix infinite recursion in app_users RLS policies.
-- The admin policies queried app_users to check role, causing recursion.
-- Use a SECURITY DEFINER function that bypasses RLS for the check.

create or replace function public.is_app_user_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from app_users
    where id = auth.uid() and role = 'admin'
  );
$$;

drop policy if exists app_users_select_admin on app_users;
drop policy if exists app_users_update_admin on app_users;

create policy app_users_select_admin on app_users
  for select to authenticated
  using (public.is_app_user_admin());

create policy app_users_update_admin on app_users
  for update to authenticated
  using (public.is_app_user_admin())
  with check (true);
