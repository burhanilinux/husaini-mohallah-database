-- FMB module permissions follow the same application roles as the main app:
-- viewers can read; editors/admins can insert/update; only admins can delete.
-- This replaces the prior authenticated-user ALL policy on each FMB table.
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'fmb_delivery',
    'fmb_dish',
    'fmb_dish_quantity',
    'fmb_distributor',
    'fmb_distributor_sector',
    'fmb_enrollment',
    'fmb_enrollment_history',
    'fmb_menu',
    'fmb_menu_dish',
    'fmb_receipt',
    'fmb_stop_request',
    'fmb_takhmeen',
    'fmb_takhmeen_year',
    'fmb_thali_type'
  ] loop
    execute format('drop policy if exists %I on public.%I', 'fmb_auth_all', tbl);
    execute format('drop policy if exists %I on public.%I', 'fmb_select_assigned_roles', tbl);
    execute format('drop policy if exists %I on public.%I', 'fmb_insert_editors', tbl);
    execute format('drop policy if exists %I on public.%I', 'fmb_update_editors', tbl);
    execute format('drop policy if exists %I on public.%I', 'fmb_delete_admins', tbl);

    execute format(
      'create policy %I on public.%I for select to authenticated using (exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid())))',
      'fmb_select_assigned_roles', tbl
    );
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role in (''admin'',''editor'')))',
      'fmb_insert_editors', tbl
    );
    execute format(
      'create policy %I on public.%I for update to authenticated using (exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role in (''admin'',''editor''))) with check (exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role in (''admin'',''editor'')))',
      'fmb_update_editors', tbl
    );
    execute format(
      'create policy %I on public.%I for delete to authenticated using (exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role = ''admin''))',
      'fmb_delete_admins', tbl
    );
    execute format('grant select, insert, update, delete on public.%I to authenticated', tbl);
  end loop;
end $$;
