-- Fix the infinite recursion by using JWT metadata for gyms policies
-- instead of security definer functions that query users table

-- Drop the problematic policies on gyms
DROP POLICY IF EXISTS "Admins can view their gym" ON gyms;
DROP POLICY IF EXISTS "Admins can update their gym" ON gyms;
DROP POLICY IF EXISTS "Admins can insert gyms" ON gyms;
DROP POLICY IF EXISTS "Admins can delete their gyms" ON gyms;
DROP POLICY IF EXISTS "Service role can manage gyms" ON gyms;

-- Create new policies for gyms that use JWT metadata directly (no recursion)
CREATE POLICY "Admins can view their gym via JWT" ON gyms
  FOR SELECT
  TO authenticated
  USING (
    id = (auth.jwt() ->> 'gym_id')::uuid OR
    created_by = auth.uid()
  );

CREATE POLICY "Admins can update their gym via JWT" ON gyms
  FOR UPDATE
  TO authenticated
  USING (
    (id = (auth.jwt() ->> 'gym_id')::uuid AND (auth.jwt() ->> 'role') = 'admin') OR
    created_by = auth.uid()
  )
  WITH CHECK (
    id = (auth.jwt() ->> 'gym_id')::uuid
  );

CREATE POLICY "Admins can insert gyms via JWT" ON gyms
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() ->> 'role') = 'admin'
  );

CREATE POLICY "Admins can delete their gyms via JWT" ON gyms
  FOR DELETE
  TO authenticated
  USING (
    (auth.jwt() ->> 'role') = 'admin' AND 
    created_by = auth.uid()
  );

-- Keep service role policy for edge functions
CREATE POLICY "Service role can manage gyms" ON gyms
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Also update the users policy to break any remaining recursion
DROP POLICY IF EXISTS "Users can view same gym members" ON users;

CREATE POLICY "Users can view same gym members via JWT" ON users
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid() OR
    gym_id = (auth.jwt() ->> 'gym_id')::uuid
  );