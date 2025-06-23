
-- Update the staff_schedules table schema to support day-of-week scheduling
ALTER TABLE staff_schedules 
DROP COLUMN IF EXISTS start_time,
DROP COLUMN IF EXISTS end_time,
DROP COLUMN IF EXISTS status,
ADD COLUMN day_of_week SMALLINT NOT NULL DEFAULT 1,
ADD COLUMN time TIME NOT NULL DEFAULT '09:00:00';

-- Add a check constraint to ensure day_of_week is between 0-6 (Sunday-Saturday)
ALTER TABLE staff_schedules 
ADD CONSTRAINT check_day_of_week 
CHECK (day_of_week >= 0 AND day_of_week <= 6);

-- Update the existing RLS policy to work with the new schema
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
