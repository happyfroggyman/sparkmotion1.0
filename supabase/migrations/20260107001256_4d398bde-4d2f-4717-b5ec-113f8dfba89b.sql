-- Add description column to classes table
ALTER TABLE public.classes 
ADD COLUMN description text;

COMMENT ON COLUMN public.classes.description IS 'Optional description of the class content and learning objectives';