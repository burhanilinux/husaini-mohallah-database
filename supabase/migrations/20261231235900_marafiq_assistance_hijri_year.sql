alter table public.marafiq_assistance_records
  add column if not exists hijri_year integer;

create index if not exists marafiq_assistance_records_hijri_year_idx
  on public.marafiq_assistance_records (hijri_year);
