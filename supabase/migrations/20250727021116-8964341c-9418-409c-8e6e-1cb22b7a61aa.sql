-- Create transactions table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  gym_id UUID REFERENCES public.gyms(id) ON DELETE CASCADE,
  amount DECIMAL NOT NULL,
  date TIMESTAMPTZ DEFAULT NOW(),
  type TEXT CHECK (type IN ('charge', 'payment', 'refund')),
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_transactions_student_date ON public.transactions(student_id, date);
CREATE INDEX IF NOT EXISTS idx_transactions_gym_date ON public.transactions(gym_id, date);

-- Insert sample transaction data for testing
INSERT INTO public.transactions (student_id, gym_id, amount, date, type, description)
SELECT 
    s.id as student_id,
    s.gym_id,
    95.00,
    CURRENT_DATE - INTERVAL '5 days',
    'charge',
    'Monthly Tuition - July'
FROM public.students s
WHERE s.gym_id IS NOT NULL
LIMIT 1;

INSERT INTO public.transactions (student_id, gym_id, amount, date, type, description)
SELECT 
    s.id as student_id,
    s.gym_id,
    -95.00,
    CURRENT_DATE - INTERVAL '5 days' + INTERVAL '5 minutes',
    'payment',
    'Payment - Credit Card ****4242'
FROM public.students s
WHERE s.gym_id IS NOT NULL
LIMIT 1;

INSERT INTO public.transactions (student_id, gym_id, amount, date, type, description)
SELECT 
    s.id as student_id,
    s.gym_id,
    50.00,
    CURRENT_DATE - INTERVAL '10 days',
    'charge',
    'Camp Registration Fee'
FROM public.students s
WHERE s.gym_id IS NOT NULL
LIMIT 1;

INSERT INTO public.transactions (student_id, gym_id, amount, date, type, description)
SELECT 
    s.id as student_id,
    s.gym_id,
    -50.00,
    CURRENT_DATE - INTERVAL '10 days' + INTERVAL '10 minutes',
    'payment',
    'Payment - Credit Card ****4242'
FROM public.students s
WHERE s.gym_id IS NOT NULL
LIMIT 1;

INSERT INTO public.transactions (student_id, gym_id, amount, date, type, description)
SELECT 
    s.id as student_id,
    s.gym_id,
    299.00,
    CURRENT_DATE - INTERVAL '15 days',
    'charge',
    'Summer Camp - Week 1'
FROM public.students s
WHERE s.gym_id IS NOT NULL
LIMIT 1;

INSERT INTO public.transactions (student_id, gym_id, amount, date, type, description)
SELECT 
    s.id as student_id,
    s.gym_id,
    -25.00,
    CURRENT_DATE - INTERVAL '3 days',
    'refund',
    'Refund - Class Cancellation'
FROM public.students s
WHERE s.gym_id IS NOT NULL
LIMIT 1;