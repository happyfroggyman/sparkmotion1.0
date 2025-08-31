-- Fix security issues with users table RLS policies
-- Drop overly permissive policies
DROP POLICY IF EXISTS "service_role_full_access" ON public.users;
DROP POLICY IF EXISTS "admins_can_view_gym_users" ON public.users;
DROP POLICY IF EXISTS "admins_can_update_gym_users" ON public.users;
DROP POLICY IF EXISTS "staff_can_view_gym_users" ON public.users;
DROP POLICY IF EXISTS "users_can_update_self" ON public.users;
DROP POLICY IF EXISTS "users_can_view_self" ON public.users;

-- Create secure, properly scoped policies for authenticated users only
CREATE POLICY "Users can view their own profile" 
ON public.users 
FOR SELECT 
TO authenticated 
USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" 
ON public.users 
FOR UPDATE 
TO authenticated 
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

CREATE POLICY "Gym admins can view users in their gym" 
ON public.users 
FOR SELECT 
TO authenticated 
USING (
  get_current_user_role_safe() = 'admin' 
  AND gym_id = get_current_user_gym_id_safe()
);

CREATE POLICY "Gym admins can update users in their gym" 
ON public.users 
FOR UPDATE 
TO authenticated 
USING (
  get_current_user_role_safe() = 'admin' 
  AND gym_id = get_current_user_gym_id_safe()
)
WITH CHECK (
  get_current_user_role_safe() = 'admin' 
  AND gym_id = get_current_user_gym_id_safe()
);

CREATE POLICY "Gym staff can view users in their gym" 
ON public.users 
FOR SELECT 
TO authenticated 
USING (
  get_current_user_role_safe() IN ('staff', 'admin') 
  AND gym_id = get_current_user_gym_id_safe()
);