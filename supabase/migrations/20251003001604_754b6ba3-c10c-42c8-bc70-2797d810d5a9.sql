-- Drop existing objects if they exist
DROP TABLE IF EXISTS public.recurring_charges CASCADE;
DROP FUNCTION IF EXISTS calculate_next_charge_date(DATE, TEXT, INTEGER) CASCADE;
DROP FUNCTION IF EXISTS process_recurring_charge(UUID) CASCADE;
DROP FUNCTION IF EXISTS process_all_due_recurring_charges() CASCADE;

-- Remove the column if it exists
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'charge_batches' 
    AND column_name = 'recurring_charge_id'
  ) THEN
    ALTER TABLE public.charge_batches DROP COLUMN recurring_charge_id;
  END IF;
END $$;

-- Create recurring_charges table
CREATE TABLE public.recurring_charges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  charge_name TEXT NOT NULL,
  description TEXT,
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  frequency TEXT NOT NULL CHECK (frequency IN ('weekly', 'bi-weekly', 'monthly', 'custom')),
  custom_interval_days INTEGER CHECK (custom_interval_days IS NULL OR custom_interval_days > 0),
  student_ids UUID[] NOT NULL DEFAULT '{}',
  start_date DATE NOT NULL,
  end_date DATE,
  next_charge_date DATE NOT NULL,
  last_charged_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add index for efficient querying
CREATE INDEX idx_recurring_charges_next_date ON public.recurring_charges(next_charge_date, is_active);
CREATE INDEX idx_recurring_charges_gym_id ON public.recurring_charges(gym_id);

-- Enable RLS
ALTER TABLE public.recurring_charges ENABLE ROW LEVEL SECURITY;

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

-- Add recurring_charge_id to charge_batches table
ALTER TABLE public.charge_batches 
ADD COLUMN recurring_charge_id UUID REFERENCES public.recurring_charges(id) ON DELETE SET NULL;

CREATE INDEX idx_charge_batches_recurring ON public.charge_batches(recurring_charge_id);

-- Function to calculate next charge date
CREATE OR REPLACE FUNCTION calculate_next_charge_date(
  p_date DATE,
  p_frequency TEXT,
  p_custom_interval_days INTEGER
) RETURNS DATE AS $$
BEGIN
  CASE p_frequency
    WHEN 'weekly' THEN
      RETURN p_date + INTERVAL '7 days';
    WHEN 'bi-weekly' THEN
      RETURN p_date + INTERVAL '14 days';
    WHEN 'monthly' THEN
      RETURN p_date + INTERVAL '1 month';
    WHEN 'custom' THEN
      IF p_custom_interval_days IS NULL THEN
        RAISE EXCEPTION 'custom_interval_days required for custom frequency';
      END IF;
      RETURN p_date + (p_custom_interval_days || ' days')::INTERVAL;
    ELSE
      RAISE EXCEPTION 'Invalid frequency: %', p_frequency;
  END CASE;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Function to process a single recurring charge
CREATE OR REPLACE FUNCTION process_recurring_charge(p_recurring_charge_id UUID)
RETURNS UUID AS $$
DECLARE
  v_charge RECORD;
  v_batch_id UUID;
  v_student_count INTEGER;
  v_total_amount NUMERIC;
  v_next_date DATE;
BEGIN
  -- Get the recurring charge details
  SELECT * INTO v_charge
  FROM recurring_charges
  WHERE id = p_recurring_charge_id AND is_active = true;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Recurring charge not found or inactive';
  END IF;
  
  -- Check if it's time to charge
  IF v_charge.next_charge_date > CURRENT_DATE THEN
    RAISE EXCEPTION 'Not due for charging yet';
  END IF;
  
  -- Check if end_date has passed
  IF v_charge.end_date IS NOT NULL AND CURRENT_DATE > v_charge.end_date THEN
    -- Deactivate the recurring charge
    UPDATE recurring_charges 
    SET is_active = false, updated_at = now()
    WHERE id = p_recurring_charge_id;
    RAISE EXCEPTION 'Recurring charge has ended';
  END IF;
  
  -- Calculate totals
  v_student_count := array_length(v_charge.student_ids, 1);
  v_total_amount := v_charge.amount * v_student_count;
  
  -- Calculate next charge date
  v_next_date := calculate_next_charge_date(
    v_charge.next_charge_date,
    v_charge.frequency,
    v_charge.custom_interval_days
  );
  
  -- Create the charge using existing process_mass_charge function
  v_batch_id := process_mass_charge(
    v_charge.gym_id,
    v_charge.student_ids,
    v_charge.amount,
    v_charge.description,
    v_charge.created_by,
    v_charge.next_charge_date::TIMESTAMP WITH TIME ZONE
  );
  
  -- Link the batch to this recurring charge
  UPDATE charge_batches
  SET recurring_charge_id = p_recurring_charge_id,
      charge_type = 'recurring'
  WHERE id = v_batch_id;
  
  -- Update the recurring charge
  UPDATE recurring_charges
  SET last_charged_date = v_charge.next_charge_date,
      next_charge_date = v_next_date,
      updated_at = now()
  WHERE id = p_recurring_charge_id;
  
  RETURN v_batch_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Function to process all due recurring charges
CREATE OR REPLACE FUNCTION process_all_due_recurring_charges()
RETURNS TABLE(
  recurring_charge_id UUID,
  charge_name TEXT,
  batch_id UUID,
  success BOOLEAN,
  error_message TEXT
) AS $$
DECLARE
  v_charge RECORD;
  v_batch_id UUID;
BEGIN
  FOR v_charge IN 
    SELECT id, charge_name
    FROM recurring_charges
    WHERE is_active = true 
      AND next_charge_date <= CURRENT_DATE
  LOOP
    BEGIN
      v_batch_id := process_recurring_charge(v_charge.id);
      
      RETURN QUERY SELECT 
        v_charge.id,
        v_charge.charge_name,
        v_batch_id,
        true,
        NULL::TEXT;
    EXCEPTION WHEN OTHERS THEN
      RETURN QUERY SELECT 
        v_charge.id,
        v_charge.charge_name,
        NULL::UUID,
        false,
        SQLERRM;
    END;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to update updated_at
CREATE TRIGGER update_recurring_charges_updated_at
  BEFORE UPDATE ON public.recurring_charges
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();