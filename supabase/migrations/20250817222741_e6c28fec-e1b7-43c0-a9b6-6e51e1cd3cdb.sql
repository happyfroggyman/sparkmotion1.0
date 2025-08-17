-- Ensure classes table has program_id column
ALTER TABLE classes ADD COLUMN IF NOT EXISTS program_id UUID REFERENCES programs(id);

-- Add RLS policy for parents to view programs for their enrolled children
CREATE POLICY "Parents can view programs for their enrolled children" ON programs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM students 
      JOIN enrollments ON students.id = enrollments.student_id 
      JOIN classes ON enrollments.class_id = classes.id 
      WHERE students.parent_id = auth.uid() 
      AND classes.program_id = programs.id 
      AND programs.gym_id = (SELECT gym_id FROM users WHERE id = auth.uid())
    )
  );