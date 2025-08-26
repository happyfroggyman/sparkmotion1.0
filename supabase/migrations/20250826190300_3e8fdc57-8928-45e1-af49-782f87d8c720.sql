-- Completely start over with the simplest possible approach
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

-- Drop all policies
DROP POLICY IF EXISTS "users_can_read_own_record" ON public.users;
DROP POLICY IF EXISTS "users_can_read_gym_members" ON public.users;
DROP POLICY IF EXISTS "users_can_insert_own" ON public.users;
DROP POLICY IF EXISTS "users_can_update_own" ON public.users;
DROP POLICY IF EXISTS "Allow supabase_auth_admin to delete users" ON public.users;

-- Re-enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Create only the most basic policies without any subqueries to users table
CREATE POLICY "users_select_own_only" ON public.users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "users_insert_own_only" ON public.users
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "users_update_own_only" ON public.users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Allow service role full access for system operations
CREATE POLICY "service_role_full_access" ON public.users
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Re-create supabase admin policy
CREATE POLICY "Allow supabase_auth_admin to delete users" ON public.users
  FOR DELETE
  TO supabase_auth_admin
  USING (true);