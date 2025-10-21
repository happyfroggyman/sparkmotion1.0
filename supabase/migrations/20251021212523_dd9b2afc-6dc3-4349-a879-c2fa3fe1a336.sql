-- Drop the default constraint first
ALTER TABLE portal_branding 
ALTER COLUMN background_transparency DROP DEFAULT;

-- Change background_transparency from boolean to integer (0-100)
ALTER TABLE portal_branding 
ALTER COLUMN background_transparency TYPE integer USING 
  CASE 
    WHEN background_transparency = true THEN 100
    WHEN background_transparency = false THEN 0
    ELSE 0
  END;

-- Set new default to 0 (no transparency)
ALTER TABLE portal_branding 
ALTER COLUMN background_transparency SET DEFAULT 0;

-- Add constraint to ensure value is between 0 and 100
ALTER TABLE portal_branding 
ADD CONSTRAINT background_transparency_range 
CHECK (background_transparency >= 0 AND background_transparency <= 100);