-- Create a security definer function to check if users are in the same gym
CREATE OR REPLACE FUNCTION public.users_in_same_gym(user1_id uuid, user2_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.users u1, public.users u2
    WHERE u1.id = user1_id
    AND u2.id = user2_id
    AND u1.gym_id = u2.gym_id
  );
$$;

-- Create a view for gym members that users can query
CREATE OR REPLACE VIEW public.gym_members AS
SELECT 
  u.id,
  u.first_name,
  u.last_name,
  u.email,
  u.role,
  u.gym_id,
  u.hourly_rate,
  u.created_at
FROM public.users u
WHERE users_in_same_gym(auth.uid(), u.id);

-- Grant access to the view
GRANT SELECT ON public.gym_members TO authenticated;

-- Create a security definer function to get gym members safely
CREATE OR REPLACE FUNCTION public.get_gym_members(gym_id_param uuid)
RETURNS TABLE(
  id uuid,
  first_name text,
  last_name text,
  email text,
  role user_role,
  gym_id uuid,
  hourly_rate numeric,
  created_at timestamptz
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT 
    u.id,
    u.first_name,
    u.last_name,
    u.email,
    u.role,
    u.gym_id,
    u.hourly_rate,
    u.created_at
  FROM public.users u
  WHERE u.gym_id = gym_id_param
  AND EXISTS (
    SELECT 1 FROM public.users requesting_user
    WHERE requesting_user.id = auth.uid()
    AND requesting_user.gym_id = gym_id_param
  );
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.users_in_same_gym(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_gym_members(uuid) TO authenticated;