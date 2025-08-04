-- Add hourly_rate and weekly_hours columns to users table if they don't exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS weekly_hours INTEGER DEFAULT 0;