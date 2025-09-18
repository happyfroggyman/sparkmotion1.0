-- Add RLS policy to allow parents to drop their children's enrollments
CREATE POLICY "Parents can drop their children's enrollments"
ON public.enrollments
FOR UPDATE
TO authenticated
USING (
  active = true AND
  EXISTS (
    SELECT 1 FROM students s 
    WHERE s.id = enrollments.student_id 
    AND s.parent_id = auth.uid()
    AND s.gym_id = enrollments.gym_id
  )
)
WITH CHECK (
  active = false AND
  EXISTS (
    SELECT 1 FROM students s 
    WHERE s.id = enrollments.student_id 
    AND s.parent_id = auth.uid()
    AND s.gym_id = enrollments.gym_id
  )
);