
-- First, let's ensure the gyms table has the parent_signup_code column
-- This will add the column if it doesn't exist, or do nothing if it already exists
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'gyms' 
        AND column_name = 'parent_signup_code'
    ) THEN
        ALTER TABLE gyms ADD COLUMN parent_signup_code TEXT;
    END IF;
END $$;

-- Also ensure we have a signup_code column for staff invitations if needed
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'gyms' 
        AND column_name = 'signup_code'
    ) THEN
        ALTER TABLE gyms ADD COLUMN signup_code TEXT;
    END IF;
END $$;
