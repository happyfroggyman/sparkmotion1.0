-- Create security definer functions to break RLS recursion
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT role::text FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_current_user_gym_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$$;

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

-- Grant execution permissions
GRANT EXECUTE ON FUNCTION public.get_current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_user_gym_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_group_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_group_admin(uuid) TO authenticated;

-- Drop existing policies that cause recursion
DROP POLICY IF EXISTS "Admins can create groups for their gym" ON public.groups;
DROP POLICY IF EXISTS "Group members can view groups" ON public.groups;
DROP POLICY IF EXISTS "Admins can delete their groups" ON public.groups;
DROP POLICY IF EXISTS "Admins can update their groups" ON public.groups;
DROP POLICY IF EXISTS "Admins can update group name" ON public.groups;

-- Create new policies using security definer functions
CREATE POLICY "Admins can create groups for their gym" ON public.groups
  FOR INSERT
  TO authenticated
  WITH CHECK (
    gym_id = get_current_user_gym_id() AND
    get_current_user_role() = 'admin'
  );

CREATE POLICY "Group members can view groups" ON public.groups
  FOR SELECT
  TO authenticated
  USING (
    is_group_member(id) OR
    get_current_user_role() = 'admin'
  );

CREATE POLICY "Admins can delete their groups" ON public.groups
  FOR DELETE
  TO authenticated
  USING (
    gym_id = get_current_user_gym_id() AND
    get_current_user_role() = 'admin'
  );

CREATE POLICY "Admins can update their groups" ON public.groups
  FOR UPDATE
  TO authenticated
  USING (
    gym_id = get_current_user_gym_id() AND
    get_current_user_role() = 'admin'
  )
  WITH CHECK (
    gym_id = get_current_user_gym_id() AND
    get_current_user_role() = 'admin'
  );

-- Drop existing group_members policies that cause recursion
DROP POLICY IF EXISTS "Admins can manage group members" ON public.group_members;
DROP POLICY IF EXISTS "Users can view their group memberships" ON public.group_members;
DROP POLICY IF EXISTS "Staff can view group memberships in their gym" ON public.group_members;

-- Create new group_members policies using security definer functions
CREATE POLICY "Admins can manage group members" ON public.group_members
  FOR ALL
  TO authenticated
  USING (
    is_group_admin(group_id) OR
    get_current_user_role() = 'admin'
  )
  WITH CHECK (
    is_group_admin(group_id) OR
    get_current_user_role() = 'admin'
  );

CREATE POLICY "Users can view their group memberships" ON public.group_members
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
  );

CREATE POLICY "Staff can view group memberships in their gym" ON public.group_members
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.groups
      WHERE groups.id = group_members.group_id 
      AND groups.gym_id = get_current_user_gym_id() 
      AND (get_current_user_role() = 'admin' OR group_members.user_id = auth.uid())
    )
  );