-- Fix the security definer functions to properly read JWT user metadata
DROP FUNCTION IF EXISTS public.get_current_user_role_safe();
DROP FUNCTION IF EXISTS public.get_current_user_gym_id_safe();

-- Create updated security definer functions that properly read JWT metadata
CREATE OR REPLACE FUNCTION public.get_current_user_role_safe()
RETURNS TEXT
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'user_metadata' ->> 'role'),
    (auth.jwt() ->> 'role'),
    'parent'
  );
$$;

CREATE OR REPLACE FUNCTION public.get_current_user_gym_id_safe()
RETURNS UUID
LANGUAGE SQL  
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(
    ((auth.jwt() -> 'user_metadata' ->> 'gym_id')::uuid),
    ((auth.jwt() ->> 'gym_id')::uuid),
    NULL
  );
$$;

-- Test the functions to see what they return
SELECT get_current_user_role_safe() as role, get_current_user_gym_id_safe() as gym_id;