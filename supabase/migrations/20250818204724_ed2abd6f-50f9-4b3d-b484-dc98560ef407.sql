-- Add preferred_processor column to gyms table
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS preferred_processor TEXT DEFAULT 'stripe' CHECK (preferred_processor IN ('stripe', 'paypal'));

-- Update RLS policies for gyms table - first check if policy exists, then create
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'gyms' 
        AND policyname = 'Admins can update gym processor'
    ) THEN
        CREATE POLICY "Admins can update gym processor" ON gyms
            FOR UPDATE
            TO authenticated
            USING (id = (SELECT gym_id FROM users WHERE id = auth.uid()) AND (SELECT role FROM users WHERE id = auth.uid()) = 'admin')
            WITH CHECK (id = (SELECT gym_id FROM users WHERE id = auth.uid()));
    END IF;
END $$;