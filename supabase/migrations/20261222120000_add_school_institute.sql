-- School / Institute attended by a Mumin. App-managed: Excel sync never writes it.
alter table public.mumin_data add column if not exists school_institute text;
notify pgrst, 'reload schema';
