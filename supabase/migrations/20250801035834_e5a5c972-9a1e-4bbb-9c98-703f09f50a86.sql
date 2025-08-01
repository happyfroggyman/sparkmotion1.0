-- Check if attendance table exists and create it with proper structure
CREATE TABLE IF NOT EXISTS public.attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL,
  class_id UUID NOT NULL,
  gym_id UUID NOT NULL,
  date DATE NOT NULL,
  present BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for attendance using existing function pattern
CREATE POLICY "Users can manage attendance for their gym" 
ON public.attendance 
FOR ALL 
TO authenticated 
USING (gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()))
WITH CHECK (gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()));

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_attendance_gym_date ON public.attendance(gym_id, date);
CREATE INDEX IF NOT EXISTS idx_attendance_class_date ON public.attendance(class_id, date);
CREATE INDEX IF NOT EXISTS idx_attendance_student_date ON public.attendance(student_id, date);