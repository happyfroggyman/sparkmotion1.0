-- Add missing gym_id column to skill_ratings if it doesn't exist
ALTER TABLE skill_ratings ADD COLUMN IF NOT EXISTS gym_id UUID REFERENCES gyms(id);

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Parents can view skill ratings for their children" ON skill_ratings;
DROP POLICY IF EXISTS "Parents can view skills for their gym" ON skills;

-- Create RLS policy for parents to view their children's skill ratings
CREATE POLICY "Parents can view skill ratings for their children" 
ON skill_ratings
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

-- Ensure skills table has proper RLS for parents to view skills for their gym
CREATE POLICY "Parents can view skills for their gym" 
ON skills
FOR SELECT
TO authenticated
USING (gym_id = (SELECT gym_id FROM users WHERE id = auth.uid()));