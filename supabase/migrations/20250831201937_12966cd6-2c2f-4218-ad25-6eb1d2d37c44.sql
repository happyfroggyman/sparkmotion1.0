-- Create security definer functions to bypass RLS recursion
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

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION public.get_current_user_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_user_gym_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_user_role() TO authenticated;

-- Drop ALL existing policies on users table to start fresh
DROP POLICY IF EXISTS "Users can view their own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.users;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.users;
DROP POLICY IF EXISTS "Admins can manage staff users" ON public.users;
DROP POLICY IF EXISTS "Users can view users in their gym" ON public.users;
DROP POLICY IF EXISTS "Admins can manage users in their gym" ON public.users;
DROP POLICY IF EXISTS "Staff can view users in their gym" ON public.users;
DROP POLICY IF EXISTS "Parents can view their own profile" ON public.users;

-- Create comprehensive secure policies using security definer functions
CREATE POLICY "Users can view their own profile and same gym users" ON public.users
  FOR SELECT
  TO authenticated
  USING (
    id = get_current_user_id() OR
    gym_id = get_current_user_gym_id()
  );

CREATE POLICY "Users can insert their own profile" ON public.users
  FOR INSERT
  TO authenticated
  WITH CHECK (
    id = get_current_user_id()
  );

CREATE POLICY "Users can update their own profile" ON public.users
  FOR UPDATE
  TO authenticated
  USING (id = get_current_user_id())
  WITH CHECK (id = get_current_user_id());

CREATE POLICY "Admins can manage users in their gym" ON public.users
  FOR ALL
  TO authenticated
  USING (
    get_current_user_role() = 'admin' AND 
    gym_id = get_current_user_gym_id()
  )
  WITH CHECK (
    get_current_user_role() = 'admin' AND 
    gym_id = get_current_user_gym_id()
  );