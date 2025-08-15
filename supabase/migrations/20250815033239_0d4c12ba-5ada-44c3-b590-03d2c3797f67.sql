-- Add gym_id and class_id columns to staff_schedules table
ALTER TABLE staff_schedules 
ADD COLUMN IF NOT EXISTS gym_id UUID REFERENCES gyms(id);

ALTER TABLE staff_schedules 
ADD COLUMN IF NOT EXISTS class_id UUID REFERENCES classes(id);

-- Update existing records to set gym_id based on staff user's gym_id
UPDATE staff_schedules 
SET gym_id = users.gym_id 
FROM users 
WHERE users.id = staff_schedules.staff_id AND staff_schedules.gym_id IS NULL;

-- Make gym_id NOT NULL after setting values
ALTER TABLE staff_schedules 
ALTER COLUMN gym_id SET NOT NULL;

-- Drop existing policies if they exist and recreate them
DROP POLICY IF EXISTS "Admins can manage staff schedules for their gym" ON staff_schedules;
DROP POLICY IF EXISTS "Staff can view their own schedules" ON staff_schedules;
DROP POLICY IF EXISTS "Admins can view classes for their gym" ON classes;

-- Create RLS policy for staff_schedules - admins can manage all schedules in their gym
CREATE POLICY "Admins can manage staff schedules for their gym" 
ON staff_schedules
FOR ALL
TO authenticated
USING (EXISTS (
  SELECT 1 FROM users 
  WHERE users.id = auth.uid() 
  AND users.gym_id = staff_schedules.gym_id
  AND users.role = 'admin'
))
WITH CHECK (EXISTS (
  SELECT 1 FROM users 
  WHERE users.id = auth.uid() 
  AND users.gym_id = staff_schedules.gym_id
  AND users.role = 'admin'
));

-- Create RLS policy for staff to view their own schedules
CREATE POLICY "Staff can view their own schedules" 
ON staff_schedules
FOR SELECT
TO authenticated
USING (staff_id = auth.uid());

-- Ensure admins can view classes for their gym
CREATE POLICY "Admins can view classes for their gym" 
ON classes
FOR SELECT
TO authenticated
USING (gym_id = (
  SELECT gym_id FROM users WHERE id = auth.uid()
));