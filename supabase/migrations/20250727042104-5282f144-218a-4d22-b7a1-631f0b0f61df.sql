-- Clean up all existing problematic policies on users table
DROP POLICY IF EXISTS "Users can read other users in same gym" ON users;
DROP POLICY IF EXISTS "Users can read other users in the same gym" ON users;
DROP POLICY IF EXISTS "Users can view users for their gym" ON users;

-- Create a single, clean policy using the security definer function
CREATE POLICY "Users can view other users in same gym" ON users
  FOR SELECT
  TO authenticated
  USING (gym_id = public.get_user_gym_id());

-- Verify the function exists and works properly
CREATE OR REPLACE FUNCTION public.get_user_gym_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$$;