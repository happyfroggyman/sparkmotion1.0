-- Step 1: Ensure enrollments table has active column and RLS policies
ALTER TABLE enrollments ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;

-- Create RLS policy for staff to view enrollments for their classes
CREATE POLICY "Staff can view enrollments for their classes" ON enrollments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM classes 
      WHERE id = enrollments.class_id 
      AND instructor = (
        SELECT id FROM users 
        WHERE id = auth.uid() 
        AND (role = 'staff' OR role = 'admin')
      )
    )
  );

-- Create additional policy for staff to view enrollments for their gym classes
CREATE POLICY "Staff can view gym enrollments" ON enrollments
  FOR SELECT
  TO authenticated
  USING (
    gym_id IN (
      SELECT gym_id FROM users 
      WHERE id = auth.uid() 
      AND (role = 'staff' OR role = 'admin')
    )
  );