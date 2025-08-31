-- Add is_new_user column to track new users for tutorial
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_new_user BOOLEAN DEFAULT true;

-- Create policy to allow users to update their new user status
CREATE POLICY "Users can update their new user status" ON users
  FOR UPDATE (is_new_user)
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());