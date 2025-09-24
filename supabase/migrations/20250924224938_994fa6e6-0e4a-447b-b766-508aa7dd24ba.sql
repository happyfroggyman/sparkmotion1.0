BEGIN;

-- Allow updates on enrollments when the class belongs to the current user's gym
CREATE POLICY "Update enrollments via class gym"
ON public.enrollments
FOR UPDATE
USING (
  EXISTS (
    SELECT 1
    FROM public.classes c
    JOIN public.users u ON u.id = auth.uid()
    WHERE c.id = enrollments.class_id
      AND c.gym_id = u.gym_id
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1
    FROM public.classes c
    JOIN public.users u ON u.id = auth.uid()
    WHERE c.id = enrollments.class_id
      AND c.gym_id = u.gym_id
  )
);

COMMIT;