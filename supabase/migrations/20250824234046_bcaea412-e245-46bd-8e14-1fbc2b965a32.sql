-- Fix staff data consistency and ensure proper IDs
-- Update staff records with correct names based on IDs
UPDATE users 
SET first_name = 'John', last_name = 'Cena'
WHERE id = '669e1122-92c9-4e7b-b19f-d4c3e7e8cb34' AND role = 'staff';

UPDATE users 
SET first_name = 'John', last_name = 'Davidson' 
WHERE id = '763beec3-b5a1-43da-8b83-51a4cbabae6b' AND role = 'staff';

-- Ensure a third staff member exists for the missing ID in messaging
INSERT INTO users (id, first_name, last_name, role, gym_id, email)
VALUES ('156537c2-3def-4140-8d5f-1cf8a1b47bcb', 'Mike', 'Johnson', 'staff', 'c9b24f49-378d-4569-befe-e408dda75c50', 'mike.johnson@test.com')
ON CONFLICT (id) DO UPDATE 
SET role = 'staff', gym_id = 'c9b24f49-378d-4569-befe-e408dda75c50', 
    first_name = 'Mike', last_name = 'Johnson';

-- Simplify and strengthen RLS policy for users table
DROP POLICY IF EXISTS "users_select_policy" ON public.users;

-- Create a more explicit policy that clearly allows admin access
CREATE POLICY "users_select_policy" ON public.users FOR SELECT USING (
  -- Users can always view their own record
  auth.uid() = id
  OR
  -- Admins can view all users in their gym (using JWT to avoid recursion)
  (
    (auth.jwt() ->> 'role') = 'admin' 
    AND 
    (auth.jwt() ->> 'gym_id')::uuid = gym_id
  )
  OR
  -- Staff can view other users in their gym
  (
    (auth.jwt() ->> 'role') = 'staff' 
    AND 
    (auth.jwt() ->> 'gym_id')::uuid = gym_id
  )
);

-- Ensure RLS is enabled
ALTER TABLE users ENABLE ROW LEVEL SECURITY;