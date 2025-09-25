-- Add registration fee fields to classes table
ALTER TABLE public.classes 
ADD COLUMN registration_fee numeric DEFAULT 0,
ADD COLUMN registration_fee_required boolean DEFAULT false,
ADD COLUMN registration_fee_description text;

-- Create student_class_registrations table to track one-time registration fee payments
CREATE TABLE public.student_class_registrations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id uuid NOT NULL,
  class_id uuid NOT NULL,
  gym_id uuid NOT NULL,
  amount_paid numeric NOT NULL,
  paid_at timestamp with time zone NOT NULL DEFAULT now(),
  session_id text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(student_id, class_id)
);

-- Enable RLS
ALTER TABLE public.student_class_registrations ENABLE ROW LEVEL SECURITY;

-- Create policies for student_class_registrations
CREATE POLICY "Users can view registrations for their gym" 
ON public.student_class_registrations 
FOR SELECT 
USING (gym_id IN (
  SELECT users.gym_id 
  FROM users 
  WHERE users.id = auth.uid()
));

CREATE POLICY "Admin/staff can manage registrations for their gym" 
ON public.student_class_registrations 
FOR ALL 
USING (gym_id IN (
  SELECT users.gym_id 
  FROM users 
  WHERE users.id = auth.uid() 
  AND users.role IN ('admin', 'staff')
))
WITH CHECK (gym_id IN (
  SELECT users.gym_id 
  FROM users 
  WHERE users.id = auth.uid() 
  AND users.role IN ('admin', 'staff')
));

-- Create index for better performance
CREATE INDEX idx_student_class_registrations_student_class ON public.student_class_registrations(student_id, class_id);
CREATE INDEX idx_student_class_registrations_gym ON public.student_class_registrations(gym_id);