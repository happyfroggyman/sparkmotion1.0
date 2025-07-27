-- Add fields to payments table for upcoming payments functionality
ALTER TABLE public.payments 
ADD COLUMN IF NOT EXISTS student_id UUID,
ADD COLUMN IF NOT EXISTS due_date TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS paid BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS recurring BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS description TEXT;

-- Add foreign key constraint for student_id
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'payments_student_id_fkey'
    ) THEN
        ALTER TABLE public.payments 
        ADD CONSTRAINT payments_student_id_fkey 
        FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Create an index for better query performance
CREATE INDEX IF NOT EXISTS idx_payments_student_due_date ON public.payments(student_id, due_date);
CREATE INDEX IF NOT EXISTS idx_payments_gym_unpaid ON public.payments(gym_id, paid, due_date);

-- Insert some sample upcoming payments for testing
INSERT INTO public.payments (student_id, gym_id, amount, due_date, paid, recurring, description)
SELECT 
    s.id as student_id,
    s.gym_id,
    95.00,
    CURRENT_DATE + INTERVAL '7 days',
    false,
    true,
    'Monthly Tuition - August'
FROM public.students s
WHERE s.gym_id IS NOT NULL
LIMIT 2;

INSERT INTO public.payments (student_id, gym_id, amount, due_date, paid, recurring, description)
SELECT 
    s.id as student_id,
    s.gym_id,
    299.00,
    CURRENT_DATE + INTERVAL '15 days',
    false,
    false,
    'Summer Camp Registration'
FROM public.students s
WHERE s.gym_id IS NOT NULL
LIMIT 1;