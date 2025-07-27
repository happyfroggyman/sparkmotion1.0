-- Create ratings table for parent feedback
CREATE TABLE public.ratings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  parent_id UUID NOT NULL,
  student_id UUID NOT NULL,
  class_id UUID,
  gym_id UUID NOT NULL,
  satisfaction_rating INTEGER NOT NULL,
  instructor_rating INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT unique_rating UNIQUE (parent_id, student_id, class_id),
  CONSTRAINT satisfaction_rating_range CHECK (satisfaction_rating BETWEEN 1 AND 5),
  CONSTRAINT instructor_rating_range CHECK (instructor_rating BETWEEN 1 AND 5)
);

-- Enable RLS
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;

-- Create policies for ratings
CREATE POLICY "Parents can create ratings for their students"
ON public.ratings
FOR INSERT
WITH CHECK (
  parent_id = auth.uid() AND 
  gym_id IN (SELECT users.gym_id FROM users WHERE users.id = auth.uid()) AND
  student_id IN (SELECT students.id FROM students WHERE students.parent_id = auth.uid())
);

CREATE POLICY "Parents can view their own ratings"
ON public.ratings
FOR SELECT
USING (
  parent_id = auth.uid() AND 
  gym_id IN (SELECT users.gym_id FROM users WHERE users.id = auth.uid())
);

CREATE POLICY "Parents can update their own ratings"
ON public.ratings
FOR UPDATE
USING (
  parent_id = auth.uid() AND 
  gym_id IN (SELECT users.gym_id FROM users WHERE users.id = auth.uid())
);

CREATE POLICY "Admins can view ratings for their gym"
ON public.ratings
FOR SELECT
USING (
  gym_id IN (SELECT users.gym_id FROM users WHERE users.id = auth.uid())
);