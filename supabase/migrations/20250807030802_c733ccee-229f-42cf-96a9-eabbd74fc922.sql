-- Test that the security definer functions work correctly
SELECT get_current_user_role() as current_role, get_user_gym_id() as current_gym_id;

-- Update the group_members policy to be more specific and avoid any potential recursion
DROP POLICY IF EXISTS "Admins can manage group members" ON group_members;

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

-- Also add a policy for users to view their own group memberships
CREATE POLICY "Users can view their group memberships" ON group_members
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Ensure all users have proper metadata for messaging
-- Update any users missing gym_id (though this shouldn't be an issue based on our query above)
UPDATE users 
SET gym_id = g.id 
FROM gyms g 
WHERE users.gym_id IS NULL 
AND users.role = 'admin' 
AND g.created_by = users.id;