-- Fix security issues with staff table RLS policies
-- Drop the insecure public policy
DROP POLICY IF EXISTS "Gym admins can manage staff" ON public.staff;

-- Create secure, properly scoped policies for authenticated users only
CREATE POLICY "Staff can view their own profile" 
ON public.staff 
FOR SELECT 
TO authenticated 
USING (auth.uid()::text = email OR auth.uid() IN (
  SELECT id FROM public.users WHERE email = staff.email
));

CREATE POLICY "Staff can update their own profile" 
ON public.staff 
FOR UPDATE 
TO authenticated 
USING (auth.uid()::text = email OR auth.uid() IN (
  SELECT id FROM public.users WHERE email = staff.email
))
WITH CHECK (auth.uid()::text = email OR auth.uid() IN (
  SELECT id FROM public.users WHERE email = staff.email
));

CREATE POLICY "Gym admins can view staff in their gym" 
ON public.staff 
FOR SELECT 
TO authenticated 
USING (
  get_current_user_role_safe() = 'admin' 
  AND gym_id = get_current_user_gym_id_safe()
);

CREATE POLICY "Gym admins can manage staff in their gym" 
ON public.staff 
FOR ALL 
TO authenticated 
USING (
  get_current_user_role_safe() = 'admin' 
  AND gym_id = get_current_user_gym_id_safe()
)
WITH CHECK (
  get_current_user_role_safe() = 'admin' 
  AND gym_id = get_current_user_gym_id_safe()
);