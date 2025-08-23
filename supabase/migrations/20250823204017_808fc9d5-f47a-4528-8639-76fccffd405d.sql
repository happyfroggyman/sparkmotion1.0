-- Step 1: Create Security Definer Functions to prevent infinite recursion
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT role::text FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_current_user_gym_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_current_user_gym_id() TO authenticated;

-- Step 2: Drop existing recursive policies on groups table
DROP POLICY IF EXISTS "Admins can create groups for their gym" ON public.groups;
DROP POLICY IF EXISTS "Group members can view groups" ON public.groups;
DROP POLICY IF EXISTS "Admins can delete their groups" ON public.groups;
DROP POLICY IF EXISTS "Admins can update their groups" ON public.groups;

-- Step 3: Create new non-recursive policies for groups table
CREATE POLICY "Admins can create groups for their gym" 
ON public.groups
FOR INSERT 
TO authenticated
WITH CHECK (
  gym_id = get_current_user_gym_id() AND 
  get_current_user_role() = 'admin'
);

CREATE POLICY "Group members can view groups" 
ON public.groups
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.group_members 
    WHERE group_id = groups.id AND user_id = auth.uid()
  ) OR 
  get_current_user_role() = 'admin'
);

CREATE POLICY "Admins can update their groups" 
ON public.groups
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

CREATE POLICY "Admins can delete their groups" 
ON public.groups
FOR DELETE 
TO authenticated
USING (
  gym_id = get_current_user_gym_id() AND 
  get_current_user_role() = 'admin'
);

-- Step 4: Drop existing recursive policies on group_members table
DROP POLICY IF EXISTS "Admins can manage group members" ON public.group_members;
DROP POLICY IF EXISTS "Staff can view group memberships in their gym" ON public.group_members;
DROP POLICY IF EXISTS "Users can view their group memberships" ON public.group_members;

-- Step 5: Create new non-recursive policies for group_members table
CREATE POLICY "Admins can manage group members" 
ON public.group_members
FOR ALL 
TO authenticated
USING (
  get_current_user_role() = 'admin' AND 
  EXISTS (
    SELECT 1 FROM public.groups 
    WHERE id = group_members.group_id AND gym_id = get_current_user_gym_id()
  )
)
WITH CHECK (
  get_current_user_role() = 'admin' AND 
  EXISTS (
    SELECT 1 FROM public.groups 
    WHERE id = group_members.group_id AND gym_id = get_current_user_gym_id()
  )
);

CREATE POLICY "Users can view their group memberships" 
ON public.group_members
FOR SELECT 
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Staff can view group memberships in their gym" 
ON public.group_members
FOR SELECT 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.groups 
    WHERE id = group_members.group_id 
    AND gym_id = get_current_user_gym_id() 
    AND (get_current_user_role() = 'admin' OR group_members.user_id = auth.uid())
  )
);