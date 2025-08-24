-- Fix infinite recursion in users table RLS policies by using security definer functions

-- First, ensure we have the necessary security definer functions
CREATE OR REPLACE FUNCTION public.get_current_user_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_current_user_gym_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT role::text FROM public.users WHERE id = auth.uid();
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_current_user_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_user_gym_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_user_role() TO authenticated;

-- Drop all existing problematic policies that cause recursion
DROP POLICY IF EXISTS "Admins can manage gym users" ON public.users;
DROP POLICY IF EXISTS "Admins can manage users" ON public.users;
DROP POLICY IF EXISTS "Admins can view gym users" ON public.users;
DROP POLICY IF EXISTS "Allow authenticated users to insert into users" ON public.users;
DROP POLICY IF EXISTS "Allow authenticated users to read own profile" ON public.users;
DROP POLICY IF EXISTS "Allow authenticated users to read their own record" ON public.users;
DROP POLICY IF EXISTS "Allow users to update their own record" ON public.users;
DROP POLICY IF EXISTS "Staff can update their profile" ON public.users;
DROP POLICY IF EXISTS "Staff can view gym users" ON public.users;
DROP POLICY IF EXISTS "Users can read own data" ON public.users;
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
DROP POLICY IF EXISTS "Users can view other users in same gym" ON public.users;
DROP POLICY IF EXISTS "Users can view own profile" ON public.users;
DROP POLICY IF EXISTS "Users can view profiles in same gym" ON public.users;
DROP POLICY IF EXISTS "Users can view profiles in their gym" ON public.users;
DROP POLICY IF EXISTS "Users can view profiles with avatars in their gym" ON public.users;

-- Create clean, non-recursive policies using security definer functions

-- Policy for users to view their own profile
CREATE POLICY "Users can view their own profile" ON public.users
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

-- Policy for users to update their own profile  
CREATE POLICY "Users can update their own profile" ON public.users
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- Policy for inserting new users (signup process)
CREATE POLICY "Users can insert their own record" ON public.users
  FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

-- Policy for admins to manage all users in their gym (avoiding recursion)
CREATE POLICY "Admins can manage gym users" ON public.users
  FOR ALL
  TO authenticated
  USING (
    id = auth.uid() OR 
    (auth.jwt() ->> 'role' = 'admin' AND gym_id = (auth.jwt() ->> 'gym_id')::uuid)
  )
  WITH CHECK (
    id = auth.uid() OR 
    (auth.jwt() ->> 'role' = 'admin' AND gym_id = (auth.jwt() ->> 'gym_id')::uuid)
  );

-- Policy for staff to view users in their gym (avoiding recursion)  
CREATE POLICY "Staff can view gym users" ON public.users
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid() OR
    (auth.jwt() ->> 'role' IN ('admin', 'staff') AND gym_id = (auth.jwt() ->> 'gym_id')::uuid)
  );