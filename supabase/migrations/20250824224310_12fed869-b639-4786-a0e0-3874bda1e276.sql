-- Fix infinite recursion in users table RLS policies
-- Drop existing problematic policies that cause recursion
DROP POLICY IF EXISTS "Admins can view staff in their gym" ON public.users;
DROP POLICY IF EXISTS "Staff can view profiles for their gym" ON public.users;
DROP POLICY IF EXISTS "Admins can view their gym users" ON public.users;
DROP POLICY IF EXISTS "Gym users can view gym members" ON public.users;

-- Create new non-recursive policies using JWT metadata directly
CREATE POLICY "users_select_own_record" ON public.users
  FOR SELECT 
  USING (auth.uid() = id);

CREATE POLICY "users_select_gym_members" ON public.users
  FOR SELECT 
  USING (
    -- Allow access if user's gym_id matches the record's gym_id
    -- AND the requesting user is admin or staff (from JWT)
    gym_id = (auth.jwt() ->> 'gym_id')::uuid
    AND (auth.jwt() ->> 'role') IN ('admin', 'staff')
  );

CREATE POLICY "users_insert_policy" ON public.users
  FOR INSERT 
  WITH CHECK (
    -- Allow insert if the user is admin or if it's a self-insert
    (auth.jwt() ->> 'role') = 'admin' 
    OR auth.uid() = id
  );

CREATE POLICY "users_update_own_record" ON public.users
  FOR UPDATE 
  USING (auth.uid() = id);

CREATE POLICY "users_update_gym_members" ON public.users
  FOR UPDATE 
  USING (
    gym_id = (auth.jwt() ->> 'gym_id')::uuid
    AND (auth.jwt() ->> 'role') = 'admin'
  )
  WITH CHECK (
    gym_id = (auth.jwt() ->> 'gym_id')::uuid
    AND (auth.jwt() ->> 'role') = 'admin'
  );

CREATE POLICY "users_delete_gym_members" ON public.users
  FOR DELETE 
  USING (
    gym_id = (auth.jwt() ->> 'gym_id')::uuid
    AND (auth.jwt() ->> 'role') = 'admin'
  );