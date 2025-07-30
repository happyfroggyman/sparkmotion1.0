-- Ensure gym_stripe_accounts table has all required columns
ALTER TABLE gym_stripe_accounts
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS payouts_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS account_status TEXT DEFAULT 'pending';

-- Ensure orders table has stripe_session_id column
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS stripe_session_id TEXT;

-- Update RLS policies for gym_stripe_accounts to be more permissive for debugging
DROP POLICY IF EXISTS "Gym admins can manage their stripe accounts" ON gym_stripe_accounts;

CREATE POLICY "Gym admins can manage their stripe accounts" ON gym_stripe_accounts
FOR ALL
TO authenticated
USING (
  gym_id IN (
    SELECT gym_id 
    FROM users 
    WHERE id = auth.uid() AND role = 'admin'
  )
)
WITH CHECK (
  gym_id IN (
    SELECT gym_id 
    FROM users 
    WHERE id = auth.uid() AND role = 'admin'
  )
);

-- Update RLS policies for orders
DROP POLICY IF EXISTS "Admins can view orders for their gym" ON orders;

CREATE POLICY "Admins can view orders for their gym" ON orders
FOR SELECT
TO authenticated
USING (
  gym_id IN (
    SELECT gym_id 
    FROM users 
    WHERE id = auth.uid()
  )
);