-- Create RLS policy for updating group names
CREATE POLICY IF NOT EXISTS "Admins can update group name" ON public.groups
  FOR UPDATE
  TO authenticated
  USING (
    creator_id = auth.uid() AND
    (SELECT role FROM public.users WHERE id = auth.uid()) = 'admin'
  )
  WITH CHECK (
    creator_id = auth.uid() AND
    (SELECT role FROM public.users WHERE id = auth.uid()) = 'admin'
  );