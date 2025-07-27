-- Add feedback and instructor_id columns to ratings table
ALTER TABLE public.ratings 
ADD COLUMN feedback TEXT,
ADD COLUMN instructor_id UUID;