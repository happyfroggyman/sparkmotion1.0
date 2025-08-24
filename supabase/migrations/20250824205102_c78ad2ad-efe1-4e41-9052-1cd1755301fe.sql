-- Fix infinite recursion in users table RLS policies
-- Step 1: Create security definer functions that bypass RLS
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT role::text FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_current_user_gym_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_user_gym_id() TO authenticated;

-- Step 2: Drop all existing users policies to prevent conflicts
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
DROP POLICY IF EXISTS "Users can view gym users" ON public.users;
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
DROP POLICY IF EXISTS "Admins can manage staff users for their gym" ON public.users;
DROP POLICY IF EXISTS "Allow authenticated users to read associated users" ON public.users;
DROP POLICY IF EXISTS "Allow users to read their own user data" ON public.users;
DROP POLICY IF EXISTS "Allow users to update their own user data" ON public.users;

-- Step 3: Create new safe RLS policies using security definer functions
-- Users can always view their own profile
CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Users can update their own profile
CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Admins can view all users in their gym
CREATE POLICY "Admins can view gym users" ON public.users
  FOR SELECT
  TO authenticated
  USING (
    (id = auth.uid()) OR 
    (public.get_current_user_role() = 'admin' AND gym_id = public.get_current_user_gym_id())
  );

-- Admins can manage users in their gym
CREATE POLICY "Admins can manage gym users" ON public.users
  FOR ALL
  TO authenticated
  USING (
    (id = auth.uid()) OR 
    (public.get_current_user_role() = 'admin' AND gym_id = public.get_current_user_gym_id())
  )
  WITH CHECK (
    (id = auth.uid()) OR 
    (public.get_current_user_role() = 'admin' AND gym_id = public.get_current_user_gym_id())
  );

-- Staff can view users in their gym (read-only)
CREATE POLICY "Staff can view gym users" ON public.users
  FOR SELECT
  TO authenticated
  USING (
    (id = auth.uid()) OR 
    (public.get_current_user_role() IN ('admin', 'staff') AND gym_id = public.get_current_user_gym_id())
  );