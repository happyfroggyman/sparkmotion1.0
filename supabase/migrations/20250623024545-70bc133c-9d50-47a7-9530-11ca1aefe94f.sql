
-- Ensure the staff_schedules table properly references users table
-- Drop any existing foreign key constraint that might be incorrect
ALTER TABLE staff_schedules 
DROP CONSTRAINT IF EXISTS staff_schedules_staff_id_fkey;

-- Add the correct foreign key constraint to reference users table
ALTER TABLE staff_schedules 
ADD CONSTRAINT staff_schedules_staff_id_fkey 
FOREIGN KEY (staff_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add RLS policy to ensure only gym admins can manage staff schedules
DROP POLICY IF EXISTS "Gym admins can manage staff schedules" ON staff_schedules;

CREATE POLICY "Gym admins can manage staff schedules"
ON staff_schedules FOR ALL
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM users u
    WHERE u.id = auth.uid()
    AND u.role = 'admin'
    AND u.gym_id = (
      SELECT gym_id FROM users 
      WHERE id = staff_schedules.staff_id
    )
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users u
    WHERE u.id = auth.uid()
    AND u.role = 'admin'
    AND u.gym_id = (
      SELECT gym_id FROM users 
      WHERE id = staff_schedules.staff_id
    )
  )
);
