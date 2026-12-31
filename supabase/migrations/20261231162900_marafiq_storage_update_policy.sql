-- Allow Marafiq-authorized admins/editors to replace an existing object in the
-- private Marafiq bucket (required for Storage upsert). Other buckets are untouched.
drop policy if exists "marafiq-files: editors can update" on storage.objects;

create policy "marafiq-files: editors can update"
on storage.objects
for update
to authenticated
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
