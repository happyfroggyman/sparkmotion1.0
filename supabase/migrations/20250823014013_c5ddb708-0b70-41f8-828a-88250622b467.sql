-- Fix infinite recursion in groups RLS policies by ensuring security definer functions exist and are properly named

-- Create or update get_current_user_role function  
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT role::text FROM public.users WHERE id = auth.uid();
$$;

-- Create or update get_current_user_gym_id function (ensure consistency with existing get_current_gym_id)
CREATE OR REPLACE FUNCTION public.get_current_user_gym_id() 
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_user_gym_id() TO authenticated;

-- Drop existing problematic policies on groups table
DROP POLICY IF EXISTS "Admins can create groups for their gym" ON public.groups;
DROP POLICY IF EXISTS "Group members can view groups" ON public.groups;
DROP POLICY IF EXISTS "Admins can delete their groups" ON public.groups;
DROP POLICY IF EXISTS "Admins can update their groups" ON public.groups;
DROP POLICY IF EXISTS "Staff can view groups in their gym" ON public.groups;

-- Create new RLS policies using security definer functions to avoid recursion
CREATE POLICY "Admins can create groups for their gym" ON public.groups
  FOR INSERT
  TO authenticated
  WITH CHECK (
    gym_id = public.get_current_user_gym_id() AND 
    public.get_current_user_role() = 'admin'
  );

CREATE POLICY "Group members can view groups" ON public.groups
  FOR SELECT  
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members 
      WHERE group_members.group_id = groups.id AND group_members.user_id = auth.uid()
    ) OR 
    public.get_current_user_role() = 'admin'
  );

CREATE POLICY "Admins can delete their groups" ON public.groups
  FOR DELETE
  TO authenticated
  USING (
    gym_id = public.get_current_user_gym_id() AND 
    public.get_current_user_role() = 'admin'
  );

CREATE POLICY "Admins can update their groups" ON public.groups
  FOR UPDATE
  TO authenticated
  USING (
    gym_id = public.get_current_user_gym_id() AND 
    public.get_current_user_role() = 'admin'
  );

-- Also update group_members policies to be consistent
DROP POLICY IF EXISTS "Admins can manage group members" ON public.group_members;

CREATE POLICY "Admins can manage group members" ON public.group_members
  FOR ALL
  TO authenticated
  USING (
    public.get_current_user_role() = 'admin' AND 
    EXISTS (
      SELECT 1 FROM public.groups 
      WHERE groups.id = group_members.group_id AND groups.gym_id = public.get_current_user_gym_id()
    )
  )
  WITH CHECK (
    public.get_current_user_role() = 'admin' AND 
    EXISTS (
      SELECT 1 FROM public.groups 
      WHERE groups.id = group_members.group_id AND groups.gym_id = public.get_current_user_gym_id()
    )
  );