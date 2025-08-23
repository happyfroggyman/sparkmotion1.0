-- Drop existing conflicting policy if it exists
DROP POLICY IF EXISTS "Admins can view students in their gym" ON public.students;

-- Create RLS policy for admin access to students
CREATE POLICY "Admins can view students in their gym" ON public.students
  FOR SELECT
  TO authenticated
  USING (
    gym_id = (SELECT gym_id FROM public.users WHERE id = auth.uid()) AND 
    (SELECT role FROM public.users WHERE id = auth.uid()) = 'admin'
  );