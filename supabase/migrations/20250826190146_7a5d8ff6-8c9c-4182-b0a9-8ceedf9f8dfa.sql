-- Fix infinite recursion by using JWT metadata for users table policies

-- Drop all existing policies on users table
DROP POLICY IF EXISTS "users_select_policy" ON public.users;
DROP POLICY IF EXISTS "users_insert_policy" ON public.users;
DROP POLICY IF EXISTS "users_update_policy" ON public.users;
DROP POLICY IF EXISTS "users_delete_policy" ON public.users;
DROP POLICY IF EXISTS "Allow supabase_auth_admin to delete users" ON public.users;

-- Create policies using JWT metadata to avoid recursion
CREATE POLICY "users_select_own_or_gym" ON public.users
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id OR 
    gym_id = (auth.jwt() ->> 'gym_id')::uuid
  );

CREATE POLICY "users_insert_own" ON public.users
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "users_update_own_or_admin" ON public.users
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = id OR 
    (
      (auth.jwt() ->> 'role') = 'admin' AND
      gym_id = (auth.jwt() ->> 'gym_id')::uuid
    )
  )
  WITH CHECK (
    auth.uid() = id OR 
    (
      (auth.jwt() ->> 'role') = 'admin' AND
      gym_id = (auth.jwt() ->> 'gym_id')::uuid
    )
  );

CREATE POLICY "users_delete_admin_only" ON public.users
  FOR DELETE
  TO authenticated
  USING (
    (auth.jwt() ->> 'role') = 'admin' AND
    gym_id = (auth.jwt() ->> 'gym_id')::uuid
  );

-- Re-create supabase admin policy
CREATE POLICY "Allow supabase_auth_admin to delete users" ON public.users
  FOR DELETE
  TO supabase_auth_admin
  USING (true);