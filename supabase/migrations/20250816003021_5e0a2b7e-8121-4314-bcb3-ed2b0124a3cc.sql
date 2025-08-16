-- Create student_skills table if not exists
CREATE TABLE IF NOT EXISTS public.student_skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL,
  skill_category TEXT NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 3),
  gym_id UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on student_skills table
ALTER TABLE public.student_skills ENABLE ROW LEVEL SECURITY;

-- Create RLS policy for staff to manage student skills for their gym
CREATE POLICY "Staff can manage student skills for their gym" ON public.student_skills
  FOR ALL
  TO authenticated
  USING (gym_id = (SELECT gym_id FROM users WHERE id = auth.uid()))
  WITH CHECK (gym_id = (SELECT gym_id FROM users WHERE id = auth.uid()));

-- Create updated_at trigger
CREATE TRIGGER update_student_skills_updated_at
  BEFORE UPDATE ON public.student_skills
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();