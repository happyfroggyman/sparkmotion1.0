-- Fix the security functions and RLS policies to avoid recursion issues

-- First, drop the problematic policies
DROP POLICY IF EXISTS "Staff can view gym users" ON users;
DROP POLICY IF EXISTS "Gym users can view all users in their gym" ON users;
DROP POLICY IF EXISTS "Admins can manage gym users" ON users;

-- Create a simpler policy that uses the JWT metadata directly (which we know contains gym_id)
-- This avoids the recursion issue with security definer functions
CREATE POLICY "Users can view gym members via JWT" ON users
  FOR SELECT
  TO authenticated
  USING (
    -- Allow users to view themselves
    id = auth.uid() OR
    -- Allow users to view others in same gym using JWT metadata
    (
      -- Check if user has admin or staff role and same gym_id
      ((auth.jwt() ->> 'role')::text IN ('admin', 'staff')) AND
      (gym_id = ((auth.jwt() ->> 'gym_id')::text)::uuid)
    )
  );

-- Test the policy by running a query as the current user
SELECT 'Policy test' as test_label, 
       COUNT(*) as staff_count,
       auth.uid() as current_user_id,
       (auth.jwt() ->> 'gym_id')::uuid as jwt_gym_id,
       (auth.jwt() ->> 'role')::text as jwt_role
FROM users 
WHERE role = 'staff' 
  AND gym_id = ((auth.jwt() ->> 'gym_id')::text)::uuid;