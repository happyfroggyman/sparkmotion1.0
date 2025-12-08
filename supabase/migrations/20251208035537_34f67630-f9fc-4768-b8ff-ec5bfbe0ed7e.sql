-- Drop the existing problematic policy that checks JWT claims incorrectly
DROP POLICY IF EXISTS "Admin or staff can manage enrollments" ON enrollments;

-- Create a new policy that correctly checks the users table
CREATE POLICY "Admin or staff can manage enrollments"
ON enrollments
FOR ALL
USING (
  gym_id IN (
    SELECT users.gym_id 
    FROM users 
    WHERE users.id = auth.uid() 
    AND (users.role = 'admin'::user_role OR users.role = 'staff'::user_role)
  )
)
WITH CHECK (
  gym_id IN (
    SELECT users.gym_id 
    FROM users 
    WHERE users.id = auth.uid() 
    AND (users.role = 'admin'::user_role OR users.role = 'staff'::user_role)
  )
);