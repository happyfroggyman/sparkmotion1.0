-- Create RLS policy to allow users to read other users in the same gym
CREATE POLICY "Users can read other users in same gym" ON users
FOR SELECT
TO authenticated
USING (gym_id = (SELECT gym_id FROM users WHERE id = auth.uid()));