-- First check if staff_reviews table exists and update it, or create it if it doesn't exist
DO $$
BEGIN
    -- Check if table exists
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'staff_reviews') THEN
        -- Table exists, add missing columns if they don't exist
        IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'staff_reviews' AND column_name = 'satisfaction_rating') THEN
            ALTER TABLE staff_reviews ADD COLUMN satisfaction_rating INTEGER CHECK (satisfaction_rating >= 1 AND satisfaction_rating <= 5);
        END IF;
        
        IF NOT EXISTS (SELECT FROM information_schema.columns WHERE table_name = 'staff_reviews' AND column_name = 'feedback') THEN
            ALTER TABLE staff_reviews ADD COLUMN feedback TEXT;
        END IF;
    ELSE
        -- Table doesn't exist, create it with all necessary columns
        CREATE TABLE staff_reviews (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            staff_id UUID REFERENCES users(id),
            parent_id UUID REFERENCES auth.users(id),
            rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
            review_text TEXT,
            satisfaction_rating INTEGER CHECK (satisfaction_rating >= 1 AND satisfaction_rating <= 5),
            feedback TEXT,
            submitted_at TIMESTAMPTZ DEFAULT NOW(),
            gym_id UUID REFERENCES gyms(id) NOT NULL
        );

        -- Enable RLS
        ALTER TABLE staff_reviews ENABLE ROW LEVEL SECURITY;

        -- Create policies
        CREATE POLICY "Admins can view staff reviews for their gym" ON staff_reviews
            FOR SELECT
            TO authenticated
            USING (gym_id = (SELECT gym_id FROM users WHERE id = auth.uid()) AND (SELECT role FROM users WHERE id = auth.uid()) = 'admin');

        CREATE POLICY "Parents can insert staff reviews for their gym" ON staff_reviews
            FOR INSERT
            TO authenticated
            WITH CHECK (gym_id = (SELECT gym_id FROM users WHERE id = auth.uid()) AND parent_id = auth.uid());
    END IF;
END $$;