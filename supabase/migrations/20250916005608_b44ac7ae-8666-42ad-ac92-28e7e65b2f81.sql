-- Add age range columns to classes table
ALTER TABLE public.classes 
ADD COLUMN min_age integer,
ADD COLUMN max_age integer;