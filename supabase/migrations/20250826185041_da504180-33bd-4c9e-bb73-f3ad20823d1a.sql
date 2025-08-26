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

-- Drop ALL existing policies on subscriptions table
DROP POLICY IF EXISTS "Admins can manage subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can manage their own subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can view their own subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can view their subscriptions" ON public.subscriptions;

-- Drop ALL existing policies on users table
DROP POLICY IF EXISTS "Allow supabase_auth_admin to delete users" ON public.users;
DROP POLICY IF EXISTS "Users can insert their own record" ON public.users;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.users;
DROP POLICY IF EXISTS "admins_can_update_staff_wages" ON public.users;
DROP POLICY IF EXISTS "users_comprehensive_select_policy" ON public.users;
DROP POLICY IF EXISTS "users_delete_gym_members" ON public.users;
DROP POLICY IF EXISTS "users_insert_policy" ON public.users;
DROP POLICY IF EXISTS "users_update_gym_members" ON public.users;
DROP POLICY IF EXISTS "users_update_own_record" ON public.users;

-- Create clean, simple policies for users table
CREATE POLICY "users_select_policy" ON public.users
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id OR 
    gym_id = (SELECT gym_id FROM public.users WHERE id = auth.uid())
  );

CREATE POLICY "users_insert_policy" ON public.users
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "users_update_policy" ON public.users
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = id OR 
    (
      (SELECT role FROM public.users WHERE id = auth.uid()) = 'admin' AND
      gym_id = (SELECT gym_id FROM public.users WHERE id = auth.uid())
    )
  )
  WITH CHECK (
    auth.uid() = id OR 
    (
      (SELECT role FROM public.users WHERE id = auth.uid()) = 'admin' AND
      gym_id = (SELECT gym_id FROM public.users WHERE id = auth.uid())
    )
  );

CREATE POLICY "users_delete_policy" ON public.users
  FOR DELETE
  TO authenticated
  USING (
    (SELECT role FROM public.users WHERE id = auth.uid()) = 'admin' AND
    gym_id = (SELECT gym_id FROM public.users WHERE id = auth.uid())
  );

-- Re-create supabase admin policy
CREATE POLICY "Allow supabase_auth_admin to delete users" ON public.users
  FOR DELETE
  TO supabase_auth_admin
  USING (true);

-- Create clean, simple policies for subscriptions table
CREATE POLICY "subscriptions_select_policy" ON public.subscriptions
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "subscriptions_insert_policy" ON public.subscriptions
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "subscriptions_update_policy" ON public.subscriptions
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "subscriptions_delete_policy" ON public.subscriptions
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());