-- Step 1: Create Security Definer Functions to break RLS recursion
CREATE OR REPLACE FUNCTION public.get_current_user_id() 
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_current_user_gym_id() 
RETURNS uuid
LANGUAGE sql
STABLE 
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER 
SET search_path TO 'public'
AS $$
  SELECT role::text FROM public.users WHERE id = auth.uid();
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_current_user_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_user_gym_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_user_role() TO authenticated;

-- Step 2: Drop problematic policies on gyms table and create new ones
DROP POLICY IF EXISTS "Admins can manage gyms" ON gyms;
DROP POLICY IF EXISTS "Admins can update gym processor" ON gyms;
DROP POLICY IF EXISTS "Allow admins to delete their gyms" ON gyms;
DROP POLICY IF EXISTS "Allow admins to insert gyms" ON gyms;
DROP POLICY IF EXISTS "Allow admins to update their gyms" ON gyms;
DROP POLICY IF EXISTS "Allow authenticated users to read associated gyms" ON gyms;
DROP POLICY IF EXISTS "Allow supabase_auth_admin to delete gyms" ON gyms;
DROP POLICY IF EXISTS "Allow users to select their gyms" ON gyms;

-- Create new non-recursive policies for gyms
CREATE POLICY "Admins can view their gym" ON gyms
  FOR SELECT
  TO authenticated
  USING (
    id = get_current_user_gym_id() OR 
    created_by = auth.uid()
  );

CREATE POLICY "Admins can update their gym" ON gyms
  FOR UPDATE
  TO authenticated
  USING (
    (id = get_current_user_gym_id() AND get_current_user_role() = 'admin') OR
    created_by = auth.uid()
  )
  WITH CHECK (
    id = get_current_user_gym_id()
  );

CREATE POLICY "Admins can insert gyms" ON gyms
  FOR INSERT
  TO authenticated
  WITH CHECK (
    get_current_user_role() = 'admin'
  );

CREATE POLICY "Admins can delete their gyms" ON gyms
  FOR DELETE
  TO authenticated
  USING (
    get_current_user_role() = 'admin' AND 
    created_by = auth.uid()
  );

-- Create policy for service role access (for supabase functions)
CREATE POLICY "Service role can manage gyms" ON gyms
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Update users table policies to use security definer functions
DROP POLICY IF EXISTS "Admins can view all gym users direct lookup" ON users;

CREATE POLICY "Users can view same gym members" ON users
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid() OR
    gym_id = get_current_user_gym_id()
  );