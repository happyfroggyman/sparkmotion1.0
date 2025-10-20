-- Fix security: Add search_path to update_portal_branding_updated_at function
CREATE OR REPLACE FUNCTION update_portal_branding_updated_at()
RETURNS TRIGGER 
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;