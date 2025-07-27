-- Create programs table only (skills table already exists)
CREATE TABLE IF NOT EXISTS public.programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  gym_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on programs table
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;

-- Create policies for programs table
CREATE POLICY "Users can view programs for their gym" ON public.programs
FOR SELECT USING (gym_id IN (
  SELECT users.gym_id FROM users WHERE users.id = auth.uid()
));

CREATE POLICY "Users can create programs for their gym" ON public.programs
FOR INSERT WITH CHECK (gym_id IN (
  SELECT users.gym_id FROM users WHERE users.id = auth.uid()
));

-- Add program_id column to skills table if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'skills' AND column_name = 'program_id') THEN
    ALTER TABLE public.skills ADD COLUMN program_id UUID REFERENCES public.programs(id) ON DELETE CASCADE;
  END IF;
END $$;