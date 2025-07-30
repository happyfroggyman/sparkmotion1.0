-- Step 1: Ensure gym_stripe_accounts table has all required columns
ALTER TABLE gym_stripe_accounts
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS payouts_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS account_status TEXT DEFAULT 'pending';

-- Add unique constraint on gym_id if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'unique_gym_id' 
        AND conrelid = 'gym_stripe_accounts'::regclass
    ) THEN
        ALTER TABLE gym_stripe_accounts ADD CONSTRAINT unique_gym_id UNIQUE (gym_id);
    END IF;
END $$;

-- Step 2: Ensure orders table has stripe_session_id column
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS stripe_session_id TEXT;

-- Step 3: Insert test data for the specific gym if it doesn't exist
INSERT INTO gym_stripe_accounts (gym_id, stripe_account_id, onboarding_completed, payouts_enabled, account_status)
VALUES ('b1dfec84-291b-4117-a19e-d841a92b77b1', 'test_acct_123', false, false, 'pending')
ON CONFLICT (gym_id) DO NOTHING;

-- Step 4: Temporarily disable RLS for debugging, then re-enable with proper policies
ALTER TABLE gym_stripe_accounts DISABLE ROW LEVEL SECURITY;
ALTER TABLE gym_stripe_accounts ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Gym admins can manage their stripe accounts" ON gym_stripe_accounts;
DROP POLICY IF EXISTS "Edge functions can manage stripe accounts" ON gym_stripe_accounts;

-- Create more permissive policies for debugging
CREATE POLICY "Gym admins can manage their stripe accounts" ON gym_stripe_accounts
  FOR ALL
  TO authenticated
  USING (gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()) OR auth.uid() IS NOT NULL)
  WITH CHECK (gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()) OR auth.uid() IS NOT NULL);

CREATE POLICY "Edge functions can manage stripe accounts" ON gym_stripe_accounts
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Orders table policies
DROP POLICY IF EXISTS "Admins can view orders for their gym" ON orders;
CREATE POLICY "Admins can view orders for their gym" ON orders
  FOR SELECT
  TO authenticated
  USING (gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()));

-- Insert test order data
INSERT INTO orders (gym_id, user_id, amount_total, status, created_at, stripe_session_id)
VALUES ('b1dfec84-291b-4117-a19e-d841a92b77b1', '8af968a1-2db0-425e-bc81-8bcc90031f88', 1000, 'paid', NOW(), 'cs_test_123')
ON CONFLICT DO NOTHING;