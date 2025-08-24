-- Fix infinite recursion in users table policies
-- Drop existing users policies that may cause recursion
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update own avatar" ON public.users;

-- Create safe users policies using direct auth.uid() comparisons
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Users can view gym users" ON public.users
  FOR SELECT
  TO authenticated
  USING (gym_id IN (SELECT gym_id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());