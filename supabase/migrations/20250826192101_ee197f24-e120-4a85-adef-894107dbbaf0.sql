-- Fix infinite recursion in users table RLS policies
-- Drop the problematic policies first
DROP POLICY IF EXISTS "admins_can_view_gym_users" ON public.users;
DROP POLICY IF EXISTS "staff_can_view_gym_users" ON public.users;
DROP POLICY IF EXISTS "admins_can_update_gym_users" ON public.users;

-- Create security definer functions to avoid recursion
-- These functions can bypass RLS to get user info safely
CREATE OR REPLACE FUNCTION public.get_current_user_role_safe()
RETURNS TEXT
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(
    (auth.jwt() ->> 'role'),
    'parent'
  );
$$;

CREATE OR REPLACE FUNCTION public.get_current_user_gym_id_safe()
RETURNS UUID
LANGUAGE SQL  
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COALESCE(
    ((auth.jwt() ->> 'gym_id')::uuid),
    NULL
  );
$$;

-- Create safe RLS policies using JWT data instead of querying users table
-- Admins can view all users in their gym
CREATE POLICY "admins_can_view_gym_users" ON public.users 
FOR SELECT USING (
    get_current_user_role_safe() = 'admin' 
    AND gym_id = get_current_user_gym_id_safe()
);

-- Staff and admins can view users in their gym  
CREATE POLICY "staff_can_view_gym_users" ON public.users 
FOR SELECT USING (
    get_current_user_role_safe() IN ('staff', 'admin')
    AND gym_id = get_current_user_gym_id_safe()
);

-- Admins can update users in their gym
CREATE POLICY "admins_can_update_gym_users" ON public.users 
FOR UPDATE USING (
    get_current_user_role_safe() = 'admin' 
    AND gym_id = get_current_user_gym_id_safe()
);