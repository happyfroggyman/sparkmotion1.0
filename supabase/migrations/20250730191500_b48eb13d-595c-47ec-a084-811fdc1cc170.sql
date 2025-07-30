-- First, check if we have any duplicate gym_id entries
SELECT gym_id, COUNT(*) as count
FROM gym_stripe_accounts 
GROUP BY gym_id 
HAVING COUNT(*) > 1;

-- Add unique constraint on gym_id if it doesn't exist
ALTER TABLE gym_stripe_accounts 
DROP CONSTRAINT IF EXISTS unique_gym_id;

ALTER TABLE gym_stripe_accounts 
ADD CONSTRAINT unique_gym_id UNIQUE (gym_id);

-- Ensure columns exist
ALTER TABLE gym_stripe_accounts
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS payouts_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS account_status TEXT DEFAULT 'pending';

-- Ensure stripe_session_id column exists in orders table
ALTER TABLE orders
ADD COLUMN IF NOT EXISTS stripe_session_id TEXT;