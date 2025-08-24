-- Create a more permissive RLS policy for debugging
-- This will help us understand what's happening with authentication

-- Drop the current policy
DROP POLICY IF EXISTS "Users can view gym members via JWT" ON users;

-- Create a more permissive policy for admins that doesn't rely on JWT metadata
-- Instead, it uses a subquery to get the current user's gym_id
CREATE POLICY "Admins can view all gym users direct lookup" ON users
  FOR SELECT
  TO authenticated
  USING (
    -- Allow users to view themselves
    id = auth.uid() OR
    -- Allow users to view others in same gym by looking up their gym_id
    (
      gym_id IN (
        SELECT u.gym_id 
        FROM users u 
        WHERE u.id = auth.uid() 
          AND u.role IN ('admin', 'staff')
      )
    )
  );

-- Test this new policy
SELECT 'Testing new policy' as test_label,
       auth.uid() as current_user,
       COUNT(*) as total_users_visible
FROM users;