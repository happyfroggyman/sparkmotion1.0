-- Make parent_id column nullable to allow unlinking parent accounts
ALTER TABLE public.students ALTER COLUMN parent_id DROP NOT NULL;