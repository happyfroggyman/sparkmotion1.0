-- Step 1: Ensure hourly_rate and weekly_hours columns exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS weekly_hours INTEGER DEFAULT 40;

-- Step 2: Update RLS policies to ensure admins can manage staff in their gym
DROP POLICY IF EXISTS "Admins can manage staff for their gym" ON users;
DROP POLICY IF EXISTS "Admins can manage staff users for their gym" ON users;

CREATE POLICY "Admins can manage staff users for their gym" ON users
    FOR ALL
    TO authenticated
    USING (
        (auth.uid() = id) OR  -- Users can manage themselves
        (role = 'staff' AND gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid())) OR  -- Staff in same gym as current user
        (EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'admin' AND u.gym_id = users.gym_id))  -- Admin managing staff in their gym
    )
    WITH CHECK (
        (auth.uid() = id) OR  -- Users can update themselves
        (role = 'staff' AND gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid())) OR  -- Staff in same gym as current user
        (EXISTS (SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'admin' AND u.gym_id = users.gym_id))  -- Admin managing staff in their gym
    );