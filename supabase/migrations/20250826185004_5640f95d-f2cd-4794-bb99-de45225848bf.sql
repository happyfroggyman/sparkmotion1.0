-- Create security definer functions to break RLS recursion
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
GRANT EXECUTE ON FUNCTION public.get_current_user_id() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_current_user_gym_id() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.get_current_user_role() TO authenticated, anon;

-- Drop ALL existing policies on users table first
DROP POLICY IF EXISTS "Users can view their own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.users;
DROP POLICY IF EXISTS "Admins can manage staff users" ON public.users;
DROP POLICY IF EXISTS "Gym staff can manage users" ON public.users;
DROP POLICY IF EXISTS "Users can view users in their gym" ON public.users;
DROP POLICY IF EXISTS "Admins can manage all users in their gym" ON public.users;

-- Create simplified non-recursive policies for users table
CREATE POLICY "Users can view users in their gym" ON public.users
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid() OR 
    gym_id = (SELECT gym_id FROM public.users WHERE id = auth.uid())
  );

CREATE POLICY "Users can update their own profile" ON public.users
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "Admins and staff can manage users in their gym" ON public.users
  FOR ALL
  TO authenticated
  USING (
    id = auth.uid() OR
    (
      (SELECT role FROM public.users WHERE id = auth.uid()) IN ('admin', 'staff') AND
      gym_id = (SELECT gym_id FROM public.users WHERE id = auth.uid())
    )
  )
  WITH CHECK (
    id = auth.uid() OR
    (
      (SELECT role FROM public.users WHERE id = auth.uid()) IN ('admin', 'staff') AND
      gym_id = (SELECT gym_id FROM public.users WHERE id = auth.uid())
    )
  );

-- Drop and recreate subscriptions policies if they exist
DROP POLICY IF EXISTS "Users can view their subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can view their own subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Admins can manage subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Admins can manage subscriptions in their gym" ON public.subscriptions;

-- Create simple policies for subscriptions table
CREATE POLICY "Users can view their own subscriptions" ON public.subscriptions
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can manage their own subscriptions" ON public.subscriptions
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());