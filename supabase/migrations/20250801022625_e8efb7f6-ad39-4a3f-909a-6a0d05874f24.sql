-- Add drop_date and drop_reason fields to enrollments table
ALTER TABLE public.enrollments
ADD COLUMN IF NOT EXISTS drop_date TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS drop_reason TEXT;