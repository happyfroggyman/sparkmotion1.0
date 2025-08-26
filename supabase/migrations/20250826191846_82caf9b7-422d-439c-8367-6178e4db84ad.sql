-- Fix users table RLS policies to allow proper gym member access
-- Drop the overly restrictive policies
DROP POLICY IF EXISTS "users_select_own_only" ON public.users;
DROP POLICY IF EXISTS "users_update_own_only" ON public.users;
DROP POLICY IF EXISTS "users_insert_own_only" ON public.users;

-- Create new, more appropriate policies
-- Users can always view themselves
CREATE POLICY "users_can_view_self" ON public.users 
FOR SELECT USING (auth.uid() = id);

-- Users can update themselves
CREATE POLICY "users_can_update_self" ON public.users 
FOR UPDATE USING (auth.uid() = id);

-- Admins can view all users in their gym
CREATE POLICY "admins_can_view_gym_users" ON public.users 
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.users admin_user 
        WHERE admin_user.id = auth.uid() 
        AND admin_user.role = 'admin' 
        AND admin_user.gym_id = users.gym_id
    )
);

-- Admins can update users in their gym (for wage editing, etc.)
CREATE POLICY "admins_can_update_gym_users" ON public.users 
FOR UPDATE USING (
    EXISTS (
        SELECT 1 FROM public.users admin_user 
        WHERE admin_user.id = auth.uid() 
        AND admin_user.role = 'admin' 
        AND admin_user.gym_id = users.gym_id
    )
);

-- Staff can view other users in their gym (for messaging, etc.)
CREATE POLICY "staff_can_view_gym_users" ON public.users 
FOR SELECT USING (
    EXISTS (
        SELECT 1 FROM public.users staff_user 
        WHERE staff_user.id = auth.uid() 
        AND staff_user.role IN ('staff', 'admin')
        AND staff_user.gym_id = users.gym_id
    )
);

-- Service role and auth admin policies remain as they were