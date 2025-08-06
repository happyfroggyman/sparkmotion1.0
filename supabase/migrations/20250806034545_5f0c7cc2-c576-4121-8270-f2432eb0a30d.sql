-- Drop the problematic policy that's causing infinite recursion
DROP POLICY IF EXISTS "Admins can manage group members" ON group_members;

-- Create new policy using security definer functions to avoid recursion
CREATE POLICY "Admins can manage group members" ON group_members
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM groups g 
      WHERE g.id = group_members.group_id 
      AND g.gym_id = get_user_gym_id() 
      AND get_current_user_role() = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM groups g 
      WHERE g.id = group_members.group_id 
      AND g.gym_id = get_user_gym_id() 
      AND get_current_user_role() = 'admin'
    )
  );