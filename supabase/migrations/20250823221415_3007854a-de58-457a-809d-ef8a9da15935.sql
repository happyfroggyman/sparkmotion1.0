-- Create improved RLS policy for admin access to students
CREATE POLICY IF NOT EXISTS "Admins can view students in their gym" ON public.students
  FOR SELECT
  TO authenticated
  USING (
    gym_id = (SELECT gym_id FROM public.users WHERE id = auth.uid()) AND 
    (SELECT role FROM public.users WHERE id = auth.uid()) = 'admin'
  );