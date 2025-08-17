-- Check if students table has avatar_url column, add if missing
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'students' 
        AND column_name = 'avatar_url'
    ) THEN
        ALTER TABLE students ADD COLUMN avatar_url TEXT;
    END IF;
END $$;

-- Ensure RLS policy allows staff to view student profiles in their gym
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE schemaname = 'public' 
        AND tablename = 'students' 
        AND policyname = 'Staff can view student profiles in their gym'
    ) THEN
        DROP POLICY "Staff can view student profiles in their gym" ON students;
    END IF;
END$$;

CREATE POLICY "Staff can view student profiles in their gym" ON students
    FOR SELECT
    TO authenticated
    USING (gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()));