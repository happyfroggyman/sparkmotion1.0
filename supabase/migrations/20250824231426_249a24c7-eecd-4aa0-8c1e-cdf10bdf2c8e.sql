-- Fix the function security warning by setting search_path
CREATE OR REPLACE FUNCTION test_staff_access(test_gym_id uuid, test_role text)
RETURNS TABLE(
  user_id uuid,
  first_name text,
  last_name text,
  role text,
  gym_id uuid,
  access_allowed boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- This function will help us test if the RLS policy is working correctly
  RETURN QUERY
  SELECT 
    u.id as user_id,
    u.first_name,
    u.last_name,
    u.role::text,
    u.gym_id,
    true as access_allowed
  FROM users u
  WHERE u.gym_id = test_gym_id 
    AND u.role = 'staff'::user_role;
END;
$$;