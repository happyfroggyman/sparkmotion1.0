-- Step 1: Add new RLS policy for parents that uses database joins instead of JWT metadata
CREATE POLICY "Parents can view their children's enrollments via database" 
ON public.enrollments 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 
    FROM students s 
    JOIN users u ON u.id = s.parent_id 
    WHERE s.id = enrollments.student_id 
    AND u.id = auth.uid()
    AND u.gym_id = enrollments.gym_id
  )
);

-- Step 2: Clean up duplicate enrollments - keep only the most recent one for each student/class combination
WITH duplicate_enrollments AS (
  SELECT id, 
         ROW_NUMBER() OVER (
           PARTITION BY student_id, class_id, gym_id 
           ORDER BY created_at DESC
         ) as rn
  FROM public.enrollments
  WHERE active = true
)
DELETE FROM public.enrollments 
WHERE id IN (
  SELECT id FROM duplicate_enrollments WHERE rn > 1
);

-- Step 3: Add a unique constraint to prevent future duplicates (for active enrollments)
CREATE UNIQUE INDEX CONCURRENTLY idx_enrollments_unique_active 
ON public.enrollments (student_id, class_id, gym_id) 
WHERE active = true;