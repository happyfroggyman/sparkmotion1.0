-- Add phone_number and notification_preferences columns to users table
ALTER TABLE public.users 
ADD COLUMN phone_number TEXT,
ADD COLUMN notification_preferences JSONB DEFAULT '{"email": true, "sms": false}'::jsonb;