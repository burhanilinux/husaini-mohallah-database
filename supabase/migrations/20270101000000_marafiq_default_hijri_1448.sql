-- Set the current Marafiq Assistance year to 1448H for existing unassigned rows
-- and make 1448 the database default for future assistance records.
update public.marafiq_assistance_records
set hijri_year = 1448
where hijri_year is null;

alter table public.marafiq_assistance_records
  alter column hijri_year set default 1448;
