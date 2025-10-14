-- Add payment tracking columns to payments table
ALTER TABLE payments 
ADD COLUMN IF NOT EXISTS payment_method TEXT,
ADD COLUMN IF NOT EXISTS payment_notes TEXT,
ADD COLUMN IF NOT EXISTS deposited BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS deposit_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS deposit_batch_id UUID;

-- Add payment tracking columns to inventory_sales table
ALTER TABLE inventory_sales 
ADD COLUMN IF NOT EXISTS payment_method TEXT DEFAULT 'cash',
ADD COLUMN IF NOT EXISTS deposited BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS deposit_date TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS deposit_batch_id UUID;

-- Create bank_deposits table
CREATE TABLE IF NOT EXISTS bank_deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
  deposit_date TIMESTAMP WITH TIME ZONE NOT NULL,
  total_amount NUMERIC NOT NULL DEFAULT 0,
  cash_amount NUMERIC NOT NULL DEFAULT 0,
  check_amount NUMERIC NOT NULL DEFAULT 0,
  payment_ids UUID[] DEFAULT '{}',
  sale_ids UUID[] DEFAULT '{}',
  notes TEXT,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on bank_deposits table
ALTER TABLE bank_deposits ENABLE ROW LEVEL SECURITY;

-- RLS Policies for bank_deposits
CREATE POLICY "Gym admins can view bank deposits"
ON bank_deposits FOR SELECT
USING (gym_id IN (
  SELECT gym_id FROM users WHERE id = auth.uid() AND role = 'admin'::user_role
));

CREATE POLICY "Gym admins can create bank deposits"
ON bank_deposits FOR INSERT
WITH CHECK (gym_id IN (
  SELECT gym_id FROM users WHERE id = auth.uid() AND role = 'admin'::user_role
));

CREATE POLICY "Gym admins can update bank deposits"
ON bank_deposits FOR UPDATE
USING (gym_id IN (
  SELECT gym_id FROM users WHERE id = auth.uid() AND role = 'admin'::user_role
));

CREATE POLICY "Gym admins can delete bank deposits"
ON bank_deposits FOR DELETE
USING (gym_id IN (
  SELECT gym_id FROM users WHERE id = auth.uid() AND role = 'admin'::user_role
));