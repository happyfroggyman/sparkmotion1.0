-- Create substitute_requests table for managing class substitute requests
CREATE TABLE public.substitute_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL,
  staff_id UUID NOT NULL,
  requested_substitute_id UUID,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  gym_id UUID NOT NULL
);

-- Enable RLS
ALTER TABLE public.substitute_requests ENABLE ROW LEVEL SECURITY;

-- Create policies for substitute requests
CREATE POLICY "Admins can manage substitute requests for their gym" 
ON public.substitute_requests 
FOR ALL 
USING (gym_id = get_current_user_gym_id() AND get_current_user_role() = 'admin')
WITH CHECK (gym_id = get_current_user_gym_id() AND get_current_user_role() = 'admin');

CREATE POLICY "Staff can create substitute requests for their gym" 
ON public.substitute_requests 
FOR INSERT 
WITH CHECK (staff_id = auth.uid() AND gym_id = get_current_user_gym_id());

CREATE POLICY "Staff can view their own substitute requests" 
ON public.substitute_requests 
FOR SELECT 
USING (staff_id = auth.uid() AND gym_id = get_current_user_gym_id());