-- Preserve original notes while making item-level assistance searchable and reportable.
alter table public.marafiq_assistance_records
  add column if not exists assistance_item text;

-- Historical imports stored household goods and other support in notes.
-- Copy the existing note text into the new display field without changing or deleting notes.
update public.marafiq_assistance_records
set assistance_item = notes
where assistance_item is null
  and notes is not null
  and btrim(notes) <> '';
