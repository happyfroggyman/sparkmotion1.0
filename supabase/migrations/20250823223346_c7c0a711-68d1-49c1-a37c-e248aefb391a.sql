-- Create improved RLS policy for viewing user profiles with avatars in same gym
DROP POLICY IF EXISTS "Users can view profiles with avatars in their gym" ON public.users;

CREATE POLICY "Users can view profiles with avatars in their gym" ON public.users
  FOR SELECT
  TO authenticated
  USING (
    gym_id = (SELECT gym_id FROM public.users WHERE id = auth.uid())
  );