-- First, ensure we have the required security definer functions
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_current_user_gym_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
AS $$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_user_gym_id() TO authenticated;

-- Drop the problematic policy that's causing recursion
DROP POLICY IF EXISTS "Admins can manage group members" ON public.group_members;

-- Create a simplified policy that avoids recursion by using direct security definer functions
CREATE POLICY "Admins can manage group members" ON public.group_members
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.groups g 
      WHERE g.id = group_members.group_id 
      AND g.gym_id = get_current_user_gym_id() 
      AND get_current_user_role() = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.groups g 
      WHERE g.id = group_members.group_id 
      AND g.gym_id = get_current_user_gym_id() 
      AND get_current_user_role() = 'admin'
    )
  );