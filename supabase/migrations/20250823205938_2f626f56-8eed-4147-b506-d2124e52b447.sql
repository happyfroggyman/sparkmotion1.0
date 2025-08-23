-- Create additional Security Definer Functions to eliminate all circular references

CREATE OR REPLACE FUNCTION public.is_group_member(group_id_param uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = 'public'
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
SET search_path = 'public'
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

-- Update groups policies to use the new security definer functions
DROP POLICY IF EXISTS "Group members can view groups" ON public.groups;

CREATE POLICY "Group members can view groups" 
ON public.groups
FOR SELECT 
TO authenticated
USING (
  public.is_group_member(groups.id) OR 
  get_current_user_role() = 'admin'
);

-- Update group_members policies to use security definer functions
DROP POLICY IF EXISTS "Admins can manage group members" ON public.group_members;

CREATE POLICY "Admins can manage group members" 
ON public.group_members
FOR ALL 
TO authenticated
USING (
  public.is_group_admin(group_members.group_id) OR
  get_current_user_role() = 'admin'
)
WITH CHECK (
  public.is_group_admin(group_members.group_id) OR
  get_current_user_role() = 'admin'
);