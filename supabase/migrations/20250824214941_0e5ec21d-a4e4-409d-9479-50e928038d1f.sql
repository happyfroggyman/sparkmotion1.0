-- Fix RLS policies for staff access
-- First, check what RLS policies exist on users table
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check 
FROM pg_policies 
WHERE tablename = 'users';

-- Drop any conflicting policies and recreate them properly
DROP POLICY IF EXISTS "Admins can view all gym users" ON users;
DROP POLICY IF EXISTS "Staff can view gym users" ON users; 
DROP POLICY IF EXISTS "Users can view users for their gym" ON users;
DROP POLICY IF EXISTS "Users can see all users in same gym" ON users;

-- Create a comprehensive policy that allows admins and staff to view users in their gym
CREATE POLICY "Gym users can view all users in their gym" ON users
  FOR SELECT
  TO authenticated
  USING (
    -- Allow users to see themselves
    id = auth.uid() OR
    -- Allow users to see others in the same gym
    gym_id = get_current_user_gym_id()
  );

-- Verify the policy is working by testing the query
SELECT 'Testing RLS policy' as test, 
       id, first_name, last_name, role, gym_id 
FROM users 
WHERE role = 'staff' 
AND gym_id = get_current_user_gym_id();