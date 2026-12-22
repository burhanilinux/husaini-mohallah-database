-- Optional school or institute name for each Mumin.
ALTER TABLE public.mumin_data
  ADD COLUMN IF NOT EXISTS school_institute TEXT;
