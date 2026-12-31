-- Marafiq Module foundation.
-- Additive only: this migration creates isolated Marafiq-owned tables and a private bucket.
-- Mumin profile fields are NOT copied: the module links to public.mumin_data.
-- Source UUIDs are retained so the import can be re-run idempotently and audited.

create table if not exists public.marafiq_mumin_links (
  source_mumin_id uuid primary key,
  mumin_id bigint references public.mumin_data(id) on delete set null,
  its_no text,
  match_status text not null default 'pending'
    check (match_status in ('pending','linked','unmatched','ambiguous')),
  match_note text,
  linked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists marafiq_mumin_links_mumin_idx
  on public.marafiq_mumin_links(mumin_id);
create index if not exists marafiq_mumin_links_its_idx
  on public.marafiq_mumin_links(its_no);

create table if not exists public.marafiq_sectors (
  id uuid primary key,
  name text not null,
  masool text,
  source_created_at timestamptz,
  migrated_at timestamptz not null default now()
);

create table if not exists public.marafiq_sub_sectors (
  id uuid primary key,
  sector_id uuid references public.marafiq_sectors(id) on delete set null,
  name text not null,
  musaid text,
  source_created_at timestamptz,
  migrated_at timestamptz not null default now()
);
create index if not exists marafiq_sub_sectors_sector_idx
  on public.marafiq_sub_sectors(sector_id);

create table if not exists public.marafiq_occupations (
  id uuid primary key,
  name text not null,
  source_created_at timestamptz,
  migrated_at timestamptz not null default now()
);

create table if not exists public.marafiq_sub_occupations (
  id uuid primary key,
  occupation_id uuid references public.marafiq_occupations(id) on delete set null,
  name text not null,
  source_created_at timestamptz,
  migrated_at timestamptz not null default now()
);
create index if not exists marafiq_sub_occupations_occupation_idx
  on public.marafiq_sub_occupations(occupation_id);

create table if not exists public.marafiq_assistance_records (
  id uuid primary key,
  source_mumin_id uuid references public.marafiq_mumin_links(source_mumin_id) on delete set null,
  mumin_id bigint references public.mumin_data(id) on delete set null,
  its_no text,
  -- Retained as a historical source snapshot; UI profile headings must use mumin_data.
  source_full_name text,
  sabil_no text,
  assistance_type text not null,
  year integer not null,
  amount numeric,
  notes text,
  source_created_at timestamptz,
  migrated_at timestamptz not null default now()
);
create index if not exists marafiq_assistance_mumin_idx
  on public.marafiq_assistance_records(mumin_id);
create index if not exists marafiq_assistance_its_idx
  on public.marafiq_assistance_records(its_no);
create index if not exists marafiq_assistance_year_idx
  on public.marafiq_assistance_records(year);

create table if not exists public.marafiq_files (
  id uuid primary key,
  source_mumin_id uuid references public.marafiq_mumin_links(source_mumin_id) on delete set null,
  mumin_id bigint references public.mumin_data(id) on delete set null,
  file_name text not null,
  source_file_path text not null,
  storage_path text,
  file_type text,
  file_size bigint,
  category text not null default 'general',
  uploaded_by text,
  source_created_at timestamptz,
  migration_status text not null default 'pending'
    check (migration_status in ('pending','copied','missing_source','unmatched','error')),
  migration_note text,
  migrated_at timestamptz not null default now()
);
create index if not exists marafiq_files_mumin_idx
  on public.marafiq_files(mumin_id);
create index if not exists marafiq_files_status_idx
  on public.marafiq_files(migration_status);

create table if not exists public.marafiq_activity_log (
  id uuid primary key,
  source_mumin_id uuid references public.marafiq_mumin_links(source_mumin_id) on delete set null,
  mumin_id bigint references public.mumin_data(id) on delete set null,
  action text not null,
  details jsonb,
  performed_by text,
  source_created_at timestamptz,
  migrated_at timestamptz not null default now()
);
create index if not exists marafiq_activity_mumin_idx
  on public.marafiq_activity_log(mumin_id);
create index if not exists marafiq_activity_created_idx
  on public.marafiq_activity_log(source_created_at desc);

create table if not exists public.marafiq_reception_visits (
  id uuid primary key,
  visit_date date not null,
  ticket_no integer not null,
  its_no text not null,
  mumin_name text not null,
  sabil_no text,
  reason text not null,
  remarks text,
  status text not null default 'waiting',
  created_by text,
  source_created_at timestamptz not null default now(),
  called_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  migrated_at timestamptz not null default now(),
  unique (visit_date, ticket_no)
);

create table if not exists public.marafiq_reception_ticket_counters (
  visit_date date primary key,
  next_ticket integer not null default 1
);

-- Record import runs and reconciliation outcomes without storing profile copies.
create table if not exists public.marafiq_migration_runs (
  id uuid primary key default gen_random_uuid(),
  source_project_ref text not null,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  status text not null default 'planned'
    check (status in ('planned','running','completed','completed_with_issues','failed')),
  summary jsonb not null default '{}'::jsonb,
  created_by text
);

-- Apply the existing Husaini role model to every Marafiq-owned table.
-- Signed-in users with an app role can read; editors/admins write; admins delete.
alter table public.marafiq_mumin_links enable row level security;
alter table public.marafiq_sectors enable row level security;
alter table public.marafiq_sub_sectors enable row level security;
alter table public.marafiq_occupations enable row level security;
alter table public.marafiq_sub_occupations enable row level security;
alter table public.marafiq_assistance_records enable row level security;
alter table public.marafiq_files enable row level security;
alter table public.marafiq_activity_log enable row level security;
alter table public.marafiq_reception_visits enable row level security;
alter table public.marafiq_reception_ticket_counters enable row level security;
alter table public.marafiq_migration_runs enable row level security;

do $$
declare
  tbl text;
  tables text[] := array[
    'marafiq_mumin_links','marafiq_sectors','marafiq_sub_sectors',
    'marafiq_occupations','marafiq_sub_occupations',
    'marafiq_assistance_records','marafiq_files','marafiq_activity_log',
    'marafiq_reception_visits','marafiq_reception_ticket_counters',
    'marafiq_migration_runs'
  ];
begin
  foreach tbl in array tables loop
    execute format('drop policy if exists %I on public.%I', tbl || '_select_roles', tbl);
    execute format(
      'create policy %I on public.%I for select to authenticated using (exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid())))',
      tbl || '_select_roles', tbl
    );
    execute format('drop policy if exists %I on public.%I', tbl || '_insert_editors', tbl);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role in (''admin'',''editor'')))',
      tbl || '_insert_editors', tbl
    );
    execute format('drop policy if exists %I on public.%I', tbl || '_update_editors', tbl);
    execute format(
      'create policy %I on public.%I for update to authenticated using (exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role in (''admin'',''editor''))) with check (exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role in (''admin'',''editor'')))',
      tbl || '_update_editors', tbl
    );
    execute format('drop policy if exists %I on public.%I', tbl || '_delete_admins', tbl);
    execute format(
      'create policy %I on public.%I for delete to authenticated using (exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role = ''admin''))',
      tbl || '_delete_admins', tbl
    );
    execute format('grant select, insert, update, delete on public.%I to authenticated', tbl);
  end loop;
end $$;

-- Files are copied into this private bucket in a later, separately verified import step.
insert into storage.buckets (id, name, public)
values ('marafiq-files', 'marafiq-files', false)
on conflict (id) do update set public = false;

drop policy if exists "marafiq-files: roles can read" on storage.objects;
create policy "marafiq-files: roles can read"
on storage.objects for select to authenticated
using (
  bucket_id = 'marafiq-files'
  and exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()))
);

drop policy if exists "marafiq-files: editors can upload" on storage.objects;
create policy "marafiq-files: editors can upload"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'marafiq-files'
  and exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role in ('admin','editor'))
);

drop policy if exists "marafiq-files: admins can delete" on storage.objects;
create policy "marafiq-files: admins can delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'marafiq-files'
  and exists (select 1 from public.user_roles ur where ur.user_id = (select auth.uid()) and ur.role = 'admin')
);
