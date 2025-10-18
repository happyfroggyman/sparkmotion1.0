-- Add slug column to gyms table for URL-friendly gym names
ALTER TABLE public.gyms ADD COLUMN slug text;

-- Create function to generate URL-friendly slugs
CREATE OR REPLACE FUNCTION public.generate_slug(input_text text)
RETURNS text
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN lower(
    regexp_replace(
      regexp_replace(trim(input_text), '[^a-zA-Z0-9\s-]', '', 'g'),
      '\s+', '-', 'g'
    )
  );
END;
$$;

-- Update existing gyms with slugs based on their names
UPDATE public.gyms 
SET slug = generate_slug(name)
WHERE slug IS NULL;

-- Make slug NOT NULL and add unique constraint
ALTER TABLE public.gyms 
  ALTER COLUMN slug SET NOT NULL,
  ADD CONSTRAINT gyms_slug_unique UNIQUE (slug);

-- Create index on slug for faster lookups
CREATE INDEX idx_gyms_slug ON public.gyms(slug);

-- Add RLS policy for slug-based gym lookups
CREATE POLICY "Anyone can view gym by slug"
ON public.gyms
FOR SELECT
USING (true);