-- Marafiq assistance workflow tracking.
-- Existing historical rows remain Not Set; no workflow history is inferred.
alter table public.marafiq_assistance_records
  add column if not exists workflow_status text,
  add column if not exists applied_date date,
  add column if not exists reviewed_date date,
  add column if not exists approved_date date,
  add column if not exists distributed_date date,
  add column if not exists completed_date date,
  add column if not exists approval_remarks text,
  add column if not exists updated_at timestamptz;

update public.marafiq_assistance_records
set workflow_status = 'Not Set'
where workflow_status is null;

alter table public.marafiq_assistance_records
  alter column workflow_status set default 'Applied',
  alter column workflow_status set not null,
  alter column updated_at set default now();

alter table public.marafiq_assistance_records
  drop constraint if exists marafiq_assistance_workflow_status_check;

alter table public.marafiq_assistance_records
  add constraint marafiq_assistance_workflow_status_check
  check (workflow_status in ('Not Set','Applied','Under Review','Approved','Distributed','Completed'));

create index if not exists marafiq_assistance_workflow_status_idx
  on public.marafiq_assistance_records(workflow_status);
