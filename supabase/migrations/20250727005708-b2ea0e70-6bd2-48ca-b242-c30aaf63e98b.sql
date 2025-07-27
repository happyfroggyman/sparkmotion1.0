-- Create programs table
CREATE TABLE public.programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  gym_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create skills table
CREATE TABLE public.skills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  status TEXT CHECK (status IN ('not-started', 'in-progress', 'mastered')) DEFAULT 'not-started',
  student_id UUID NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on programs table
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;

-- Enable RLS on skills table
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;

-- Create policies for programs table
CREATE POLICY "Users can view programs for their gym" ON public.programs
FOR SELECT USING (gym_id IN (
  SELECT users.gym_id FROM users WHERE users.id = auth.uid()
));

CREATE POLICY "Users can create programs for their gym" ON public.programs
FOR INSERT WITH CHECK (gym_id IN (
  SELECT users.gym_id FROM users WHERE users.id = auth.uid()
));

-- Create policies for skills table
CREATE POLICY "Users can view skills for their gym" ON public.skills
FOR SELECT USING (EXISTS (
  SELECT 1 FROM users WHERE users.id = auth.uid() AND users.gym_id IN (
    SELECT p.gym_id FROM programs p WHERE p.id = skills.program_id
  )
));

CREATE POLICY "Users can create skills for their gym" ON public.skills
FOR INSERT WITH CHECK (EXISTS (
  SELECT 1 FROM users WHERE users.id = auth.uid() AND users.gym_id IN (
    SELECT p.gym_id FROM programs p WHERE p.id = skills.program_id
  )
));

CREATE POLICY "Users can update skills for their gym" ON public.skills
FOR UPDATE USING (EXISTS (
  SELECT 1 FROM users WHERE users.id = auth.uid() AND users.gym_id IN (
    SELECT p.gym_id FROM programs p WHERE p.id = skills.program_id
  )
));