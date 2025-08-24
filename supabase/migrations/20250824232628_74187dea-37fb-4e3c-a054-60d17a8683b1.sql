-- Simplify RLS policy for users table to ensure admin can access staff
-- Drop existing SELECT policies and create a single clear one
DROP POLICY IF EXISTS "Users can view their own profile" ON public.users;
DROP POLICY IF EXISTS "users_select_gym_members" ON public.users;
DROP POLICY IF EXISTS "users_select_own_record" ON public.users;

-- Create a single, clear SELECT policy
CREATE POLICY "users_select_policy" ON public.users FOR SELECT USING (
  -- Users can view their own record
  auth.uid() = id
  OR
  -- Admins can view users in their gym (using JWT metadata to avoid recursion)
  ((auth.jwt() ->> 'role') = 'admin' AND (auth.jwt() ->> 'gym_id')::uuid = gym_id)
);

-- Ensure RLS is enabled
ALTER TABLE users ENABLE ROW LEVEL SECURITY;