-- Add missing columns to student_skills table
ALTER TABLE public.student_skills 
ADD COLUMN IF NOT EXISTS gym_id UUID,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW();

-- Update existing records to set gym_id based on student's gym
UPDATE public.student_skills 
SET gym_id = (SELECT gym_id FROM students WHERE students.id = student_skills.student_id)
WHERE gym_id IS NULL;

-- Make gym_id NOT NULL after updating existing records
ALTER TABLE public.student_skills 
ALTER COLUMN gym_id SET NOT NULL;

-- Enable RLS on student_skills table (if not already enabled)
ALTER TABLE public.student_skills ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Staff can manage student skills for their gym" ON public.student_skills;

-- Create RLS policy for staff to manage student skills for their gym
CREATE POLICY "Staff can manage student skills for their gym" ON public.student_skills
  FOR ALL
  TO authenticated
  USING (gym_id = (SELECT gym_id FROM users WHERE id = auth.uid()))
  WITH CHECK (gym_id = (SELECT gym_id FROM users WHERE id = auth.uid()));

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS update_student_skills_updated_at ON public.student_skills;

-- Create updated_at trigger
CREATE TRIGGER update_student_skills_updated_at
  BEFORE UPDATE ON public.student_skills
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();