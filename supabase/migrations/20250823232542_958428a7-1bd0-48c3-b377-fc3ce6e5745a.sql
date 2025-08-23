-- Ensure proper RLS policies for avatar updates
-- Allow users to update their own avatar_url
CREATE POLICY IF NOT EXISTS "Users can update own avatar" 
ON users 
FOR UPDATE 
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Ensure users can view their own profile
CREATE POLICY IF NOT EXISTS "Users can view own profile" 
ON users 
FOR SELECT 
TO authenticated
USING (id = auth.uid() OR gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()));