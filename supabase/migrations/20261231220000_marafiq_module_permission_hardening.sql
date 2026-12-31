-- Keep Marafiq module authorization reproducible in source control.
-- The same hardening was applied to the live Husaini database during migration;
-- this idempotent migration makes fresh/rebuilt environments enforce the same rules.
-- The marafiq-files bucket remains private.

do $$
declare
  tbl text;
  tables text[] := array[
    'marafiq_mumin_links',
    'marafiq_sectors',
    'marafiq_sub_sectors',
    'marafiq_occupations',
    'marafiq_sub_occupations',
    'marafiq_assistance_records',
    'marafiq_files',
    'marafiq_activity_log',
    'marafiq_reception_visits',
    'marafiq_reception_ticket_counters',
    'marafiq_migration_runs'
  ];
begin
  foreach tbl in array tables loop
    execute format('drop policy if exists %I on public.%I', tbl || '_select_roles', tbl);
    execute format(
      'create policy %I on public.%I for select to authenticated using (
        exists (
          select 1 from public.user_roles ur
          where ur.user_id = (select auth.uid())
            and (
              ur.role = ''admin''
              or coalesce(ur.allowed_modules, array[]::text[]) @> array[''marafiq'']::text[]
            )
        )
      )',
      tbl || '_select_roles', tbl
    );

    execute format('drop policy if exists %I on public.%I', tbl || '_insert_editors', tbl);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (
        exists (
          select 1 from public.user_roles ur
          where ur.user_id = (select auth.uid())
            and ur.role in (''admin'', ''editor'')
            and (
              ur.role = ''admin''
              or coalesce(ur.allowed_modules, array[]::text[]) @> array[''marafiq'']::text[]
            )
        )
      )',
      tbl || '_insert_editors', tbl
    );

    execute format('drop policy if exists %I on public.%I', tbl || '_update_editors', tbl);
    execute format(
      'create policy %I on public.%I for update to authenticated
       using (
         exists (
           select 1 from public.user_roles ur
           where ur.user_id = (select auth.uid())
             and ur.role in (''admin'', ''editor'')
             and (
               ur.role = ''admin''
               or coalesce(ur.allowed_modules, array[]::text[]) @> array[''marafiq'']::text[]
             )
         )
       )
       with check (
         exists (
           select 1 from public.user_roles ur
           where ur.user_id = (select auth.uid())
             and ur.role in (''admin'', ''editor'')
             and (
               ur.role = ''admin''
               or coalesce(ur.allowed_modules, array[]::text[]) @> array[''marafiq'']::text[]
             )
         )
       )',
      tbl || '_update_editors', tbl
    );

    execute format('drop policy if exists %I on public.%I', tbl || '_delete_admins', tbl);
    execute format(
      'create policy %I on public.%I for delete to authenticated using (
        exists (
          select 1 from public.user_roles ur
          where ur.user_id = (select auth.uid())
            and ur.role = ''admin''
        )
      )',
      tbl || '_delete_admins', tbl
    );
  end loop;
end $$;

-- Restrict all operations in the private Marafiq bucket to users with the
-- Marafiq module permission. Editors/admins can upload/update; only admins delete.
drop policy if exists "marafiq-files: roles can read" on storage.objects;
create policy "marafiq-files: roles can read"
on storage.objects for select to authenticated
using (
  bucket_id = 'marafiq-files'
  and exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and (
        ur.role = 'admin'
        or coalesce(ur.allowed_modules, array[]::text[]) @> array['marafiq']::text[]
      )
  )
);

drop policy if exists "marafiq-files: editors can upload" on storage.objects;
create policy "marafiq-files: editors can upload"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'marafiq-files'
  and exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role in ('admin', 'editor')
      and (
        ur.role = 'admin'
        or coalesce(ur.allowed_modules, array[]::text[]) @> array['marafiq']::text[]
      )
  )
);

drop policy if exists "marafiq-files: editors can update" on storage.objects;
create policy "marafiq-files: editors can update"
on storage.objects for update to authenticated
using (
  bucket_id = 'marafiq-files'
  and exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role in ('admin', 'editor')
      and (
        ur.role = 'admin'
        or coalesce(ur.allowed_modules, array[]::text[]) @> array['marafiq']::text[]
      )
  )
)
with check (
  bucket_id = 'marafiq-files'
  and exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role in ('admin', 'editor')
      and (
        ur.role = 'admin'
        or coalesce(ur.allowed_modules, array[]::text[]) @> array['marafiq']::text[]
      )
  )
);

drop policy if exists "marafiq-files: admins can delete" on storage.objects;
create policy "marafiq-files: admins can delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'marafiq-files'
  and exists (
    select 1 from public.user_roles ur
    where ur.user_id = (select auth.uid())
      and ur.role = 'admin'
  )
);

update storage.buckets
set public = false
where id = 'marafiq-files';
