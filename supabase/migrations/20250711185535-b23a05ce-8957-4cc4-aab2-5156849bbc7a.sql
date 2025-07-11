
-- Create table to track import operations
CREATE TABLE public.data_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  source_system TEXT NOT NULL CHECK (source_system IN ('iClassPro', 'JackRabbit', 'Other')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  total_records INTEGER DEFAULT 0,
  processed_records INTEGER DEFAULT 0,
  error_log TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Add RLS policies for data_imports
ALTER TABLE public.data_imports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage their gym's imports" ON public.data_imports
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin' 
      AND users.gym_id = data_imports.gym_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin' 
      AND users.gym_id = data_imports.gym_id
    )
  );

-- Create table to track mapping configurations
CREATE TABLE public.import_mappings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  source_system TEXT NOT NULL,
  source_table TEXT NOT NULL,
  source_field TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_field TEXT NOT NULL,
  transformation_rule TEXT, -- JSON string for complex transformations
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add RLS policies for import_mappings
ALTER TABLE public.import_mappings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage their gym's mappings" ON public.import_mappings
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin' 
      AND users.gym_id = import_mappings.gym_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.users 
      WHERE users.id = auth.uid() 
      AND users.role = 'admin' 
      AND users.gym_id = import_mappings.gym_id
    )
  );

-- Insert default mapping configurations for iClassPro and JackRabbit
INSERT INTO public.import_mappings (gym_id, source_system, source_table, source_field, target_table, target_field) VALUES
  -- Use a dummy gym_id for default mappings, will be copied per gym
  ('00000000-0000-0000-0000-000000000000', 'iClassPro', 'students', 'student_id', 'students', 'id'),
  ('00000000-0000-0000-0000-000000000000', 'iClassPro', 'students', 'first_name', 'students', 'first_name'),
  ('00000000-0000-0000-0000-000000000000', 'iClassPro', 'students', 'last_name', 'students', 'last_name'),
  ('00000000-0000-0000-0000-000000000000', 'iClassPro', 'students', 'email', 'students', 'email'),
  ('00000000-0000-0000-0000-000000000000', 'iClassPro', 'families', 'email', 'users', 'email'),
  ('00000000-0000-0000-0000-000000000000', 'iClassPro', 'families', 'first_name', 'users', 'first_name'),
  ('00000000-0000-0000-0000-000000000000', 'iClassPro', 'families', 'last_name', 'users', 'last_name'),
  ('00000000-0000-0000-0000-000000000000', 'JackRabbit', 'customers', 'customer_id', 'students', 'id'),
  ('00000000-0000-0000-0000-000000000000', 'JackRabbit', 'customers', 'first_name', 'students', 'first_name'),
  ('00000000-0000-0000-0000-000000000000', 'JackRabbit', 'customers', 'last_name', 'students', 'last_name'),
  ('00000000-0000-0000-0000-000000000000', 'JackRabbit', 'customers', 'email', 'students', 'email');
