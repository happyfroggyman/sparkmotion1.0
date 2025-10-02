-- Create charge_batches table for tracking mass billing operations
CREATE TABLE IF NOT EXISTS public.charge_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  batch_name TEXT NOT NULL,
  charge_description TEXT NOT NULL,
  charge_amount NUMERIC(10,2) NOT NULL,
  student_count INTEGER NOT NULL DEFAULT 0,
  total_amount NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES public.users(id),
  status TEXT NOT NULL DEFAULT 'completed',
  charge_type TEXT NOT NULL DEFAULT 'one_time',
  student_ids UUID[] NOT NULL
);

-- Create recurring_charges table for scheduled recurring billing
CREATE TABLE IF NOT EXISTS public.recurring_charges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  charge_name TEXT NOT NULL,
  charge_description TEXT,
  amount NUMERIC(10,2) NOT NULL,
  frequency TEXT NOT NULL,
  next_charge_date DATE NOT NULL,
  end_date DATE,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES public.users(id),
  student_ids UUID[] NOT NULL,
  last_processed_at TIMESTAMPTZ
);

-- Enhance payments table with mass charge support
ALTER TABLE public.payments
ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES public.charge_batches(id),
ADD COLUMN IF NOT EXISTS recurring_charge_id UUID REFERENCES public.recurring_charges(id),
ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES public.users(id),
ADD COLUMN IF NOT EXISTS is_balance_charge BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Enhance gym_credits_balance with parent support
ALTER TABLE public.gym_credits_balance
ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES public.users(id);

-- Add index for faster parent lookups
CREATE INDEX IF NOT EXISTS idx_gym_credits_balance_parent 
ON public.gym_credits_balance(parent_id);

-- Enable RLS on new tables
ALTER TABLE public.charge_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_charges ENABLE ROW LEVEL SECURITY;

-- RLS Policies for charge_batches
CREATE POLICY "Admins can view charge batches for their gym"
ON public.charge_batches FOR SELECT
USING (
  gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Admins can create charge batches for their gym"
ON public.charge_batches FOR INSERT
WITH CHECK (
  gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Admins can update charge batches for their gym"
ON public.charge_batches FOR UPDATE
USING (
  gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Admins can delete charge batches for their gym"
ON public.charge_batches FOR DELETE
USING (
  gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- RLS Policies for recurring_charges
CREATE POLICY "Admins can view recurring charges for their gym"
ON public.recurring_charges FOR SELECT
USING (
  gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Admins can create recurring charges for their gym"
ON public.recurring_charges FOR INSERT
WITH CHECK (
  gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Admins can update recurring charges for their gym"
ON public.recurring_charges FOR UPDATE
USING (
  gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

CREATE POLICY "Admins can delete recurring charges for their gym"
ON public.recurring_charges FOR DELETE
USING (
  gym_id IN (
    SELECT gym_id FROM public.users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Enhanced RLS for payments to include batch charges
CREATE POLICY "Parents can view batch payment charges"
ON public.payments FOR SELECT
USING (
  parent_id = auth.uid() OR
  student_id IN (
    SELECT id FROM public.students WHERE parent_id = auth.uid()
  )
);

-- Database function to get student parent balance
CREATE OR REPLACE FUNCTION public.get_student_parent_balance(student_uuid UUID)
RETURNS NUMERIC
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(gcb.balance, 0)
  FROM students s
  LEFT JOIN gym_credits_balance gcb ON gcb.user_id = s.parent_id
  WHERE s.id = student_uuid;
$$;

-- Database function to process mass charge
CREATE OR REPLACE FUNCTION public.process_mass_charge(
  p_gym_id UUID,
  p_student_ids UUID[],
  p_amount NUMERIC,
  p_description TEXT,
  p_created_by UUID,
  p_due_date TIMESTAMPTZ DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_batch_id UUID;
  v_student_id UUID;
  v_parent_id UUID;
  v_student_count INTEGER;
  v_total_amount NUMERIC;
BEGIN
  -- Calculate totals
  v_student_count := array_length(p_student_ids, 1);
  v_total_amount := p_amount * v_student_count;
  
  -- Create batch record
  INSERT INTO charge_batches (
    gym_id,
    batch_name,
    charge_description,
    charge_amount,
    student_count,
    total_amount,
    created_by,
    student_ids,
    status,
    charge_type
  ) VALUES (
    p_gym_id,
    'Mass Charge - ' || TO_CHAR(NOW(), 'YYYY-MM-DD HH24:MI'),
    p_description,
    p_amount,
    v_student_count,
    v_total_amount,
    p_created_by,
    p_student_ids,
    'completed',
    'one_time'
  )
  RETURNING id INTO v_batch_id;
  
  -- Loop through students and create payments
  FOREACH v_student_id IN ARRAY p_student_ids LOOP
    -- Get parent_id
    SELECT parent_id INTO v_parent_id
    FROM students WHERE id = v_student_id;
    
    -- Create payment record
    INSERT INTO payments (
      gym_id,
      student_id,
      parent_id,
      amount,
      description,
      due_date,
      paid,
      is_balance_charge,
      batch_id,
      notes
    ) VALUES (
      p_gym_id,
      v_student_id,
      v_parent_id,
      p_amount,
      p_description,
      COALESCE(p_due_date, NOW() + INTERVAL '30 days'),
      false,
      true,
      v_batch_id,
      'Mass charge: ' || p_description
    );
    
    -- Update parent balance (subtract amount as it's owed)
    INSERT INTO gym_credits_balance (
      user_id,
      gym_id,
      balance,
      parent_id
    ) VALUES (
      v_parent_id,
      p_gym_id,
      -p_amount,
      v_parent_id
    )
    ON CONFLICT (user_id) DO UPDATE
    SET balance = gym_credits_balance.balance - p_amount,
        updated_at = NOW();
  END LOOP;
  
  RETURN v_batch_id;
END;
$$;