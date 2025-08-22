-- Add avatar_url column to users table if it doesn't exist
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- Create policy for users to view profiles in their gym if it doesn't exist
DO $$ BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'users' 
        AND policyname = 'Users can view profiles in their gym'
    ) THEN
        CREATE POLICY "Users can view profiles in their gym" ON users
            FOR SELECT
            TO authenticated
            USING (gym_id = (SELECT gym_id FROM users WHERE id = auth.uid()));
    END IF;
END $$;