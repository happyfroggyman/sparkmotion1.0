-- Fix the RLS policy for gym updates to check users table instead of JWT
DROP POLICY IF EXISTS "Admins can update their gym via JWT" ON public.gyms;

CREATE POLICY "Admins can update their gym"
ON public.gyms
FOR UPDATE
USING (
  id IN (
    SELECT gym_id 
    FROM public.users 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
  OR created_by = auth.uid()
)
WITH CHECK (
  id IN (
    SELECT gym_id 
    FROM public.users 
    WHERE id = auth.uid() 
    AND role = 'admin'
  )
);