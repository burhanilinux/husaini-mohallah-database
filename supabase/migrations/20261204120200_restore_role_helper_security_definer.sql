-- Restore SECURITY DEFINER on role helper functions.
-- record_notes migration versions used current_app_role(), but replaced
-- is_admin()/can_edit() without SECURITY DEFINER. These helpers are called
-- by RLS policies that read user_roles; running them as invoker can recurse
-- through user_roles policies or fail to read the role row.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_app_role() = 'admin';
$$;

create or replace function public.can_edit()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_app_role() in ('admin', 'editor');
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.can_edit() from public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.can_edit() to authenticated;
