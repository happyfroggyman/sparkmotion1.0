-- Check current RLS policies on users table and create a better one for staff access
-- Drop the current JWT-based policy that might be problematic
DROP POLICY IF EXISTS "Users can view same gym members via JWT" ON users;

-- Create a more robust policy that allows admins to see staff in their gym
-- This uses a subquery approach that's more reliable than JWT metadata
CREATE POLICY "Admins can view staff in their gym" ON users
  FOR SELECT
  TO authenticated
  USING (
    -- Users can always see themselves
    id = auth.uid() OR
    -- Admins can see all users in their gym
    (
      EXISTS (
        SELECT 1 FROM users admin_user 
        WHERE admin_user.id = auth.uid() 
        AND admin_user.role = 'admin' 
        AND admin_user.gym_id = users.gym_id
      )
    ) OR
    -- Staff can see other staff and admins in their gym  
    (
      EXISTS (
        SELECT 1 FROM users staff_user 
        WHERE staff_user.id = auth.uid() 
        AND staff_user.role = 'staff' 
        AND staff_user.gym_id = users.gym_id
      ) AND users.role IN ('admin', 'staff')
    )
  );

-- Test the policy by running a query as the current admin user
SELECT 'Policy test - should show staff members' as test,
       COUNT(*) as staff_count
FROM users 
WHERE role = 'staff' 
AND gym_id = 'c9b24f49-378d-4569-befe-e408dda75c50';