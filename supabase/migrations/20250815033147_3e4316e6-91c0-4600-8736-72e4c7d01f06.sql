-- Add class_id column to staff_schedules table if it doesn't exist
ALTER TABLE staff_schedules 
ADD COLUMN IF NOT EXISTS class_id UUID REFERENCES classes(id);

-- Ensure proper RLS policies exist for staff_schedules
CREATE POLICY IF NOT EXISTS "Admins can manage staff schedules for their gym" 
ON staff_schedules
FOR ALL
TO authenticated
USING (EXISTS (
  SELECT 1 FROM users 
  WHERE users.id = auth.uid() 
  AND users.gym_id = staff_schedules.gym_id
))
WITH CHECK (EXISTS (
  SELECT 1 FROM users 
  WHERE users.id = auth.uid() 
  AND users.gym_id = staff_schedules.gym_id
));

-- Ensure admins can view classes for their gym
CREATE POLICY IF NOT EXISTS "Admins can view classes for their gym" 
ON classes
FOR SELECT
TO authenticated
USING (gym_id = (
  SELECT gym_id FROM users WHERE id = auth.uid()
));