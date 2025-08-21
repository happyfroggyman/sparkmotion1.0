-- Enable Row Level Security on tables that are missing it

-- Enable RLS on pending_enrollments table
ALTER TABLE public.pending_enrollments ENABLE ROW LEVEL SECURITY;

-- Enable RLS on transactions table  
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for pending_enrollments
-- Users can manage pending enrollments for their gym
CREATE POLICY "Users can manage pending enrollments for their gym" 
ON public.pending_enrollments
FOR ALL
USING (gym_id IN (
  SELECT users.gym_id 
  FROM users 
  WHERE users.id = auth.uid()
))
WITH CHECK (gym_id IN (
  SELECT users.gym_id 
  FROM users 
  WHERE users.id = auth.uid()
));

-- Create RLS policies for transactions
-- Users can manage transactions for their gym
CREATE POLICY "Users can manage transactions for their gym"
ON public.transactions  
FOR ALL
USING (gym_id IN (
  SELECT users.gym_id 
  FROM users 
  WHERE users.id = auth.uid()
))
WITH CHECK (gym_id IN (
  SELECT users.gym_id 
  FROM users 
  WHERE users.id = auth.uid()
));

-- Parents can view transactions for their students
CREATE POLICY "Parents can view transactions for their students"
ON public.transactions
FOR SELECT  
USING (
  gym_id IN (
    SELECT users.gym_id 
    FROM users 
    WHERE users.id = auth.uid()
  ) AND 
  student_id IN (
    SELECT students.id 
    FROM students 
    WHERE students.parent_id = auth.uid()
  )
);