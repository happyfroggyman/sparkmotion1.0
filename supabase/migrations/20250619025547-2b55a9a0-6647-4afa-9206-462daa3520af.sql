
-- Make stripe_subscription_id nullable to allow trial subscriptions without Stripe
ALTER TABLE subscriptions 
ALTER COLUMN stripe_subscription_id DROP NOT NULL;

-- Also update the unique constraint to allow multiple null values
-- (PostgreSQL treats multiple NULLs as distinct in unique constraints by default)
-- But we should ensure proper indexing for non-null values
DROP INDEX IF EXISTS idx_subscriptions_stripe_id;
CREATE UNIQUE INDEX idx_subscriptions_stripe_id ON subscriptions(stripe_subscription_id) WHERE stripe_subscription_id IS NOT NULL;
