-- Update the security definer functions to properly read JWT user metadata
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