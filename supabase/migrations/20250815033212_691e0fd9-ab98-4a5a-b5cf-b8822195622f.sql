-- Add class_id column to staff_schedules table if it doesn't exist
DO $$ 
BEGIN 
    IF NOT EXISTS (
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'staff_schedules' AND column_name = 'class_id'
    ) THEN
        ALTER TABLE staff_schedules ADD COLUMN class_id UUID REFERENCES classes(id);
    END IF;
END $$;

-- Drop existing policies if they exist and recreate them
DROP POLICY IF EXISTS "Admins can manage staff schedules for their gym" ON staff_schedules;
DROP POLICY IF EXISTS "Admins can view classes for their gym" ON classes;

-- Create RLS policy for staff_schedules 
CREATE POLICY "Admins can manage staff schedules for their gym" 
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

-- Create RLS policy for classes
CREATE POLICY "Admins can view classes for their gym" 
ON classes
FOR SELECT
TO authenticated
USING (gym_id = (
  SELECT gym_id FROM users WHERE id = auth.uid()
));