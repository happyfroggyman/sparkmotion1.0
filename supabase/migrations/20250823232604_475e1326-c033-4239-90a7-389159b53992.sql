-- Drop existing policies if they exist to avoid conflicts
DROP POLICY IF EXISTS "Users can update own avatar" ON users;
DROP POLICY IF EXISTS "Users can view own profile" ON users;

-- Create new RLS policies for avatar functionality
CREATE POLICY "Users can update own avatar" 
ON users 
FOR UPDATE 
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Policy for viewing profile data (needed for avatar display)
CREATE POLICY "Users can view profiles in same gym" 
ON users 
FOR SELECT 
TO authenticated
USING (gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()));