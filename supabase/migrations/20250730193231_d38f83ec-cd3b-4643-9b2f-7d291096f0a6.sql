-- Check if test data exists for the specific gym_id
SELECT * FROM gym_stripe_accounts WHERE gym_id = 'b1dfec84-291b-4117-a19e-d841a92b77b1';

-- Insert test data if it doesn't exist
INSERT INTO gym_stripe_accounts (gym_id, stripe_account_id, onboarding_completed, payouts_enabled, account_status)
VALUES ('b1dfec84-291b-4117-a19e-d841a92b77b1', 'test_acct_123', false, false, 'pending')
ON CONFLICT (gym_id) DO NOTHING;

-- Temporarily make RLS policies more permissive for debugging
DROP POLICY IF EXISTS "Gym admins can manage their stripe accounts" ON gym_stripe_accounts;

CREATE POLICY "Gym admins can manage their stripe accounts" ON gym_stripe_accounts
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);