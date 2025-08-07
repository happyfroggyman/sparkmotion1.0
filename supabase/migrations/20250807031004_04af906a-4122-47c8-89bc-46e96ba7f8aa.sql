-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Users can view their group memberships" ON group_members;

-- Add the missing policy for users to view their own group memberships
CREATE POLICY "Users can view their group memberships" ON group_members
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());