-- Create security definer function to get current user's gym_id
CREATE OR REPLACE FUNCTION public.get_current_gym_id() 
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_current_gym_id() TO authenticated;

-- Drop the existing problematic RLS policy
DROP POLICY IF EXISTS "Users can view profiles in their gym" ON public.users;

-- Create new RLS policy using the security definer function to avoid recursion
CREATE POLICY "Users can view profiles in their gym" ON public.users
  FOR SELECT
  TO authenticated
  USING (gym_id = public.get_current_gym_id());