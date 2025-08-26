-- First, let's add hourly_rate column to users table if it doesn't exist
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC DEFAULT 0;

-- Fix RLS policies on users table to allow proper access
DROP POLICY IF EXISTS "users_select_policy" ON public.users;
DROP POLICY IF EXISTS "Admins can view staff in their gym" ON public.users;
DROP POLICY IF EXISTS "Staff can view users in same gym" ON public.users;
DROP POLICY IF EXISTS "Users can view their own record" ON public.users;

-- Create a comprehensive policy that allows:
-- 1. Users to see their own record
-- 2. Admins to see all users in their gym
-- 3. Staff to see other staff in their gym
CREATE POLICY "users_comprehensive_select_policy" ON public.users 
FOR SELECT 
USING (
  auth.uid() = id  -- Users can see their own record
  OR 
  (
    -- Admins can see all users in their gym
    EXISTS (
      SELECT 1 FROM public.users admin_user 
      WHERE admin_user.id = auth.uid() 
      AND admin_user.role = 'admin' 
      AND admin_user.gym_id = users.gym_id
    )
  )
  OR
  (
    -- Staff can see other staff in the same gym
    EXISTS (
      SELECT 1 FROM public.users staff_user 
      WHERE staff_user.id = auth.uid() 
      AND staff_user.role = 'staff' 
      AND staff_user.gym_id = users.gym_id
    ) 
    AND users.role IN ('staff', 'admin')
  )
);

-- Allow admins to update staff hourly rates in their gym
CREATE POLICY "admins_can_update_staff_wages" ON public.users 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.users admin_user 
    WHERE admin_user.id = auth.uid() 
    AND admin_user.role = 'admin' 
    AND admin_user.gym_id = users.gym_id
  )
);

-- Update existing staff members to have default hourly rates if they don't have them
UPDATE public.users 
SET hourly_rate = 25.00 
WHERE role = 'staff' AND (hourly_rate IS NULL OR hourly_rate = 0);

-- Verify the data
SELECT id, first_name, last_name, role, gym_id, hourly_rate 
FROM public.users 
WHERE gym_id = 'c9b24f49-378d-4569-befe-e408dda75c50' 
ORDER BY role, first_name;