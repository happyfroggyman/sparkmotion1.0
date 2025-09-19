-- Add price column to classes table
ALTER TABLE public.classes 
ADD COLUMN price numeric DEFAULT 0.0;