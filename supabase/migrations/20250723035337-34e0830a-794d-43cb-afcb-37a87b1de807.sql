-- Create memberships table if it doesn't exist (for subscription revenue tracking)
CREATE TABLE IF NOT EXISTS public.memberships (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  amount DECIMAL NOT NULL,
  start_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  gym_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.memberships ENABLE ROW LEVEL SECURITY;

-- Create policies for memberships table
CREATE POLICY "Users can view memberships for their gym" 
ON public.memberships 
FOR SELECT 
USING (gym_id IN ( SELECT users.gym_id
   FROM users
  WHERE (users.id = auth.uid())));

CREATE POLICY "Users can create memberships for their gym" 
ON public.memberships 
FOR INSERT 
WITH CHECK (gym_id IN ( SELECT users.gym_id
   FROM users
  WHERE (users.id = auth.uid())));

CREATE POLICY "Users can update memberships for their gym" 
ON public.memberships 
FOR UPDATE 
USING (gym_id IN ( SELECT users.gym_id
   FROM users
  WHERE (users.id = auth.uid())));

CREATE POLICY "Users can delete memberships for their gym" 
ON public.memberships 
FOR DELETE 
USING (gym_id IN ( SELECT users.gym_id
   FROM users
  WHERE (users.id = auth.uid())));

-- Insert sample data for testing (only if no data exists)
INSERT INTO public.memberships (amount, gym_id, start_date)
SELECT 150.00, g.id, NOW() - INTERVAL '1 month'
FROM public.gyms g
WHERE NOT EXISTS (SELECT 1 FROM public.memberships WHERE gym_id = g.id)
LIMIT 1;

INSERT INTO public.memberships (amount, gym_id, start_date)
SELECT 175.00, g.id, NOW() - INTERVAL '2 months'
FROM public.gyms g
WHERE NOT EXISTS (SELECT 1 FROM public.memberships WHERE gym_id = g.id AND start_date < NOW() - INTERVAL '1 month')
LIMIT 1;