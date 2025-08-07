-- Enable RLS on tables that don't have it enabled
-- These tables appear to be missing RLS according to the linter

-- Check and enable RLS on skill_ratings table
ALTER TABLE public.skill_ratings ENABLE ROW LEVEL SECURITY;

-- Check and enable RLS on pending_enrollments table  
ALTER TABLE public.pending_enrollments ENABLE ROW LEVEL SECURITY;

-- Add basic RLS policies for skill_ratings (users can view ratings for their gym students)
CREATE POLICY "Users can view skill ratings for their gym students" ON public.skill_ratings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.students s
      JOIN public.users u ON s.gym_id = u.gym_id
      WHERE s.id = skill_ratings.student_id 
      AND u.id = auth.uid()
    )
  );

CREATE POLICY "Users can manage skill ratings for their gym students" ON public.skill_ratings
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.students s
      JOIN public.users u ON s.gym_id = u.gym_id
      WHERE s.id = skill_ratings.student_id 
      AND u.id = auth.uid()
      AND u.role IN ('admin', 'staff')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.students s
      JOIN public.users u ON s.gym_id = u.gym_id
      WHERE s.id = skill_ratings.student_id 
      AND u.id = auth.uid()
      AND u.role IN ('admin', 'staff')
    )
  );

-- Add basic RLS policies for pending_enrollments (users can manage for their gym)
CREATE POLICY "Users can view pending enrollments for their gym" ON public.pending_enrollments
  FOR SELECT
  TO authenticated
  USING (gym_id = get_current_user_gym_id());

CREATE POLICY "Users can manage pending enrollments for their gym" ON public.pending_enrollments
  FOR ALL
  TO authenticated
  USING (gym_id = get_current_user_gym_id())
  WITH CHECK (gym_id = get_current_user_gym_id());