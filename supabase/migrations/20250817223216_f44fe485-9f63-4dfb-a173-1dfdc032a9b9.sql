-- Ensure skill_ratings has gym_id column
ALTER TABLE skill_ratings ADD COLUMN IF NOT EXISTS gym_id UUID REFERENCES gyms(id);

-- Add RLS policy for parents to view skill ratings for their children
DROP POLICY IF EXISTS "Parents can view skill ratings for their children" ON skill_ratings;
CREATE POLICY "Parents can view skill ratings for their children" ON skill_ratings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM students 
      WHERE id = skill_ratings.student_id 
      AND parent_id = auth.uid() 
      AND gym_id = (SELECT gym_id FROM users WHERE id = auth.uid())
    )
  );