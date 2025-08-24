-- Fix infinite recursion in groups and group_members RLS policies
-- Step 1: Update existing security definer functions for membership and admin checks

-- Update is_group_member function to prevent recursion
CREATE OR REPLACE FUNCTION public.is_group_member(group_id_param uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.group_members
    WHERE group_id = group_id_param AND user_id = auth.uid()
  );
END;
$$;

-- Update is_group_admin function to prevent recursion  
CREATE OR REPLACE FUNCTION public.is_group_admin(group_id_param uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.groups
    WHERE id = group_id_param AND creator_id = auth.uid()
  );
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.is_group_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_group_admin(uuid) TO authenticated;

-- Step 2: Drop existing problematic RLS policies on groups table
DROP POLICY IF EXISTS "Admins can create groups for their gym" ON public.groups;
DROP POLICY IF EXISTS "Admins can delete their groups" ON public.groups;
DROP POLICY IF EXISTS "Admins can update their groups" ON public.groups;
DROP POLICY IF EXISTS "Group members can view groups" ON public.groups;

-- Step 3: Create new safe RLS policies for groups table using security definer functions
CREATE POLICY "Admins can create groups for their gym" ON public.groups
  FOR INSERT
  TO authenticated
  WITH CHECK (
    gym_id = public.get_current_user_gym_id() AND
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
  )
  WITH CHECK (
    gym_id = public.get_current_user_gym_id() AND
    public.get_current_user_role() = 'admin'
  );

CREATE POLICY "Group members can view groups" ON public.groups
  FOR SELECT
  TO authenticated
  USING (
    public.is_group_member(id) OR 
    public.get_current_user_role() = 'admin'
  );

-- Step 4: Drop existing problematic RLS policies on group_members table
DROP POLICY IF EXISTS "Admins can manage group members" ON public.group_members;
DROP POLICY IF EXISTS "Staff can view group memberships in their gym" ON public.group_members;
DROP POLICY IF EXISTS "Users can view their group memberships" ON public.group_members;

-- Step 5: Create new safe RLS policies for group_members table using security definer functions
CREATE POLICY "Admins can manage group members" ON public.group_members
  FOR ALL
  TO authenticated
  USING (
    public.is_group_admin(group_id) OR
    public.get_current_user_role() = 'admin'
  )
  WITH CHECK (
    public.is_group_admin(group_id) OR
    public.get_current_user_role() = 'admin'
  );

CREATE POLICY "Staff can view group memberships in their gym" ON public.group_members
  FOR SELECT
  TO authenticated
  USING (
    (user_id = public.get_current_user_id()) OR
    (EXISTS (
      SELECT 1 FROM public.groups 
      WHERE groups.id = group_members.group_id 
      AND groups.gym_id = public.get_current_user_gym_id()
      AND public.get_current_user_role() IN ('admin', 'staff')
    ))
  );

CREATE POLICY "Users can view their group memberships" ON public.group_members
  FOR SELECT
  TO authenticated
  USING (user_id = public.get_current_user_id());