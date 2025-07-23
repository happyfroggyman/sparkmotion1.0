-- Add type column to memberships table if it doesn't exist
ALTER TABLE public.memberships 
ADD COLUMN IF NOT EXISTS type TEXT DEFAULT 'Monthly' 
CHECK (type IN ('Monthly', 'Quarterly', 'Annual'));

-- Insert sample data with different membership types for testing
INSERT INTO public.memberships (amount, gym_id, type)
SELECT 75.00, g.id, 'Monthly'
FROM public.gyms g
WHERE NOT EXISTS (SELECT 1 FROM public.memberships WHERE gym_id = g.id AND type = 'Monthly')
LIMIT 1;

INSERT INTO public.memberships (amount, gym_id, type)
SELECT 200.00, g.id, 'Quarterly'
FROM public.gyms g
WHERE NOT EXISTS (SELECT 1 FROM public.memberships WHERE gym_id = g.id AND type = 'Quarterly')
LIMIT 1;

INSERT INTO public.memberships (amount, gym_id, type)
SELECT 500.00, g.id, 'Annual'
FROM public.gyms g
WHERE NOT EXISTS (SELECT 1 FROM public.memberships WHERE gym_id = g.id AND type = 'Annual')
LIMIT 1;