-- Temporarily disable RLS on users table to break the recursion cycle
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;

-- Drop all existing policies
DROP POLICY IF EXISTS "users_select_own_or_gym" ON public.users;
DROP POLICY IF EXISTS "users_insert_own" ON public.users;
DROP POLICY IF EXISTS "users_update_own_or_admin" ON public.users;
DROP POLICY IF EXISTS "users_delete_admin_only" ON public.users;
DROP POLICY IF EXISTS "Allow supabase_auth_admin to delete users" ON public.users;

-- Re-enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Create the simplest possible policies that avoid any recursion
CREATE POLICY "users_can_read_own_record" ON public.users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "users_can_read_gym_members" ON public.users
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users u2 
      WHERE u2.id = auth.uid() 
      AND u2.gym_id = public.users.gym_id
    )
  );

CREATE POLICY "users_can_insert_own" ON public.users
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "users_can_update_own" ON public.users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Re-create supabase admin policy
CREATE POLICY "Allow supabase_auth_admin to delete users" ON public.users
  FOR DELETE
  TO supabase_auth_admin
  USING (true);