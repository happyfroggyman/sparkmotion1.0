-- Add missing columns to attendance table
ALTER TABLE public.attendance 
ADD COLUMN IF NOT EXISTS gym_id UUID,
ADD COLUMN IF NOT EXISTS present BOOLEAN DEFAULT false;

-- Update existing records to set gym_id based on students table
UPDATE public.attendance 
SET gym_id = (
  SELECT s.gym_id 
  FROM students s 
  WHERE s.id = attendance.student_id
)
WHERE gym_id IS NULL;

-- Make gym_id NOT NULL after setting values
ALTER TABLE public.attendance ALTER COLUMN gym_id SET NOT NULL;

-- Update RLS policies for attendance
DROP POLICY IF EXISTS "Allow full access to attendance" ON public.attendance;

CREATE POLICY "Users can manage attendance for their gym" 
ON public.attendance 
FOR ALL 
TO authenticated 
USING (gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()))
WITH CHECK (gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()));

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_attendance_gym_date ON public.attendance(gym_id, date);
CREATE INDEX IF NOT EXISTS idx_attendance_class_date ON public.attendance(class_id, date);
CREATE INDEX IF NOT EXISTS idx_attendance_student_date ON public.attendance(student_id, date);