-- Drop existing policy if it exists and create new RLS policy for updating group names
DROP POLICY IF EXISTS "Admins can update group name" ON public.groups;

CREATE POLICY "Admins can update group name" ON public.groups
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