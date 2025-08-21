-- Create a secure function for public gym listing (only id and name)
-- This is needed for parent authentication dropdown selection

CREATE OR REPLACE FUNCTION public.get_public_gym_list()
RETURNS TABLE(id uuid, name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT g.id, g.name
  FROM gyms g
  ORDER BY g.name;
$$;

-- Grant execute permission to public for the gym list function
GRANT EXECUTE ON FUNCTION public.get_public_gym_list TO public, anon;