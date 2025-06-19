
-- First, let's identify and clean up duplicate subscriptions
-- Keep only the most recent subscription for each user_id and gym_id combination
DELETE FROM subscriptions 
WHERE id NOT IN (
  SELECT DISTINCT ON (user_id, gym_id) id
  FROM subscriptions 
  ORDER BY user_id, gym_id, created_at DESC
);

-- Add a unique constraint to prevent future duplicates
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_user_gym_subscription 
ON subscriptions(user_id, gym_id);
