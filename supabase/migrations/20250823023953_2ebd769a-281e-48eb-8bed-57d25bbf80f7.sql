-- Step 1: Create or replace security definer functions
CREATE OR REPLACE FUNCTION get_current_user_role() 
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT role::text FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION get_current_user_gym_id() 
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION get_current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION get_current_user_gym_id() TO authenticated;

-- Step 2: Drop existing problematic RLS policies on groups table
DROP POLICY IF EXISTS "Admins can create groups for their gym" ON groups;
DROP POLICY IF EXISTS "Admins can delete their groups" ON groups;
DROP POLICY IF EXISTS "Admins can update their groups" ON groups;
DROP POLICY IF EXISTS "Group members can view groups" ON groups;

-- Step 3: Create new non-recursive RLS policies for groups table
CREATE POLICY "Admins can create groups for their gym" ON groups
  FOR INSERT 
  TO authenticated
  WITH CHECK (
    gym_id = get_current_user_gym_id() AND 
    get_current_user_role() = 'admin'
  );

CREATE POLICY "Admins can delete their groups" ON groups
  FOR DELETE
  TO authenticated
  USING (
    gym_id = get_current_user_gym_id() AND 
    get_current_user_role() = 'admin'
  );

CREATE POLICY "Admins can update their groups" ON groups
  FOR UPDATE
  TO authenticated
  USING (
    gym_id = get_current_user_gym_id() AND 
    get_current_user_role() = 'admin'
  );

CREATE POLICY "Group members can view groups" ON groups
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_id = groups.id AND user_id = auth.uid()
    ) OR get_current_user_role() = 'admin'
  );

-- Step 4: Update group_members RLS policies to avoid circular references
DROP POLICY IF EXISTS "Admins can manage group members" ON group_members;
DROP POLICY IF EXISTS "Staff can view group memberships in their gym" ON group_members;
DROP POLICY IF EXISTS "Users can view their group memberships" ON group_members;

CREATE POLICY "Admins can manage group members" ON group_members
  FOR ALL
  TO authenticated
  USING (
    get_current_user_role() = 'admin' AND 
    EXISTS (
      SELECT 1 FROM groups 
      WHERE id = group_id AND gym_id = get_current_user_gym_id()
    )
  )
  WITH CHECK (
    get_current_user_role() = 'admin' AND 
    EXISTS (
      SELECT 1 FROM groups 
      WHERE id = group_id AND gym_id = get_current_user_gym_id()
    )
  );

CREATE POLICY "Staff can view group memberships in their gym" ON group_members
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM groups 
      WHERE id = group_id AND gym_id = get_current_user_gym_id() AND 
      (get_current_user_role() = 'admin' OR user_id = auth.uid())
    )
  );

CREATE POLICY "Users can view their group memberships" ON group_members
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());