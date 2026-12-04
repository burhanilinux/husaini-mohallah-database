-- Restrict private Storage access to users assigned in public.user_roles.
-- The former global "auth only storage" policy granted every authenticated
-- account access to every bucket and bypassed the narrower bucket policies.
drop policy if exists "auth only storage" on storage.objects;

drop policy if exists "uploads: signed-in users can read" on storage.objects;
create policy "uploads: assigned users can read"
on storage.objects for select to authenticated
using (
  bucket_id = 'uploads'
  and exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()))
);

drop policy if exists "uploads: assigned editors can upload" on storage.objects;
create policy "uploads: assigned editors can upload"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'uploads'
  and exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role in ('admin','editor'))
);

drop policy if exists "uploads: assigned editors can update" on storage.objects;
create policy "uploads: assigned editors can update"
on storage.objects for update to authenticated
using (
  bucket_id = 'uploads'
  and exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role in ('admin','editor'))
)
with check (
  bucket_id = 'uploads'
  and exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role in ('admin','editor'))
);

drop policy if exists "uploads: assigned admins can delete" on storage.objects;
create policy "uploads: assigned admins can delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'uploads'
  and exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role = 'admin')
);

drop policy if exists "survey-legacy: signed-in users can read" on storage.objects;
create policy "survey-legacy: assigned users can read"
on storage.objects for select to authenticated
using (
  bucket_id = 'survey-legacy'
  and exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()))
);
