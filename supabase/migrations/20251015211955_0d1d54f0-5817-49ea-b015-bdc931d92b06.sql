-- Drop existing table and policies if they exist
DROP TABLE IF EXISTS public.pending_enrollments CASCADE;

-- Create pending_enrollments table
CREATE TABLE public.pending_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  parent_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Enable RLS
ALTER TABLE public.pending_enrollments ENABLE ROW LEVEL SECURITY;

-- Allow parents to insert their own pending enrollments
CREATE POLICY "Parents can create pending enrollments"
ON public.pending_enrollments
FOR INSERT
TO authenticated
WITH CHECK (parent_id = auth.uid());

-- Allow parents to view their own pending enrollments
CREATE POLICY "Parents can view their own pending enrollments"
ON public.pending_enrollments
FOR SELECT
TO authenticated
USING (parent_id = auth.uid());

-- Allow service role to manage all pending enrollments (for edge functions)
CREATE POLICY "Service role can manage pending enrollments"
ON public.pending_enrollments
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Allow parents to delete their own pending enrollments
CREATE POLICY "Parents can delete their own pending enrollments"
ON public.pending_enrollments
FOR DELETE
TO authenticated
USING (parent_id = auth.uid());