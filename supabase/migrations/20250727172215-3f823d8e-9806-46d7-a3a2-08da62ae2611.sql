-- Create policies table for storing agreement metadata
CREATE TABLE IF NOT EXISTS public.policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  file_path TEXT NOT NULL,
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),
  accepted_by JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.policies ENABLE ROW LEVEL SECURITY;

-- Create policies for admins to manage policies for their gym
CREATE POLICY "Admins can manage policies for their gym" ON public.policies
  FOR ALL
  TO authenticated
  USING (gym_id = get_user_gym_id())
  WITH CHECK (gym_id = get_user_gym_id());

-- Create policies for parents/staff to view policies for their gym
CREATE POLICY "Users can view policies for their gym" ON public.policies
  FOR SELECT
  TO authenticated
  USING (gym_id = get_user_gym_id());

-- Create storage bucket for policies
INSERT INTO storage.buckets (id, name, public) 
VALUES ('policies', 'policies', true)
ON CONFLICT (id) DO NOTHING;

-- Create storage policies for policies bucket
CREATE POLICY "Admins can upload policies for their gym" ON storage.objects
  FOR INSERT 
  TO authenticated
  WITH CHECK (
    bucket_id = 'policies' AND 
    auth.uid() IN (
      SELECT id FROM public.users 
      WHERE role = 'admin' AND gym_id IS NOT NULL
    )
  );

CREATE POLICY "Users can view policies for their gym" ON storage.objects
  FOR SELECT 
  TO authenticated
  USING (
    bucket_id = 'policies' AND 
    (storage.foldername(name))[1] = (
      SELECT gym_id::text FROM public.users WHERE id = auth.uid()
    )
  );

-- Add trigger for updating updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_policies_updated_at BEFORE UPDATE ON public.policies
FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();