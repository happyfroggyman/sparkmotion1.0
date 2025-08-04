-- Step 1: Ensure hourly_rate and weekly_hours columns exist
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS hourly_rate NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS weekly_hours INTEGER DEFAULT 40;

-- Step 2: Check current users and add sample staff data if needed
-- First, let's see what gym_id values exist
DO $$
DECLARE
    gym_id_val UUID;
    admin_count INTEGER;
    staff_count INTEGER;
BEGIN
    -- Get the first available gym_id from existing users
    SELECT gym_id INTO gym_id_val FROM users WHERE gym_id IS NOT NULL LIMIT 1;
    
    IF gym_id_val IS NOT NULL THEN
        -- Count existing staff for this gym
        SELECT COUNT(*) INTO staff_count FROM users WHERE role = 'staff' AND gym_id = gym_id_val;
        
        -- Only insert sample staff if none exist
        IF staff_count = 0 THEN
            INSERT INTO users (id, first_name, last_name, role, gym_id, hourly_rate, weekly_hours, email, created_at)
            VALUES 
                (gen_random_uuid(), 'John', 'Doe', 'staff', gym_id_val, 25.00, 40, 'john.doe@example.com', NOW()),
                (gen_random_uuid(), 'Jane', 'Smith', 'staff', gym_id_val, 35.00, 40, 'jane.smith@example.com', NOW()),
                (gen_random_uuid(), 'Mike', 'Johnson', 'staff', gym_id_val, 30.00, 40, 'mike.johnson@example.com', NOW());
            
            RAISE NOTICE 'Added 3 sample staff members for gym_id: %', gym_id_val;
        ELSE
            RAISE NOTICE 'Staff already exist for gym_id: %, count: %', gym_id_val, staff_count;
        END IF;
    ELSE
        RAISE NOTICE 'No gym_id found in users table';
    END IF;
END $$;

-- Step 3: Update RLS policies to ensure admins can manage staff in their gym
DROP POLICY IF EXISTS "Admins can manage staff for their gym" ON users;

CREATE POLICY "Admins can manage staff users for their gym" ON users
    FOR ALL
    TO authenticated
    USING (
        (auth.uid() = id) OR  -- Users can manage themselves
        (role = 'staff' AND gym_id = (SELECT gym_id FROM users WHERE id = auth.uid())) OR  -- Staff in same gym
        (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin' AND gym_id = users.gym_id))  -- Admin managing staff in their gym
    )
    WITH CHECK (
        (auth.uid() = id) OR  -- Users can update themselves
        (role = 'staff' AND gym_id = (SELECT gym_id FROM users WHERE id = auth.uid())) OR  -- Staff in same gym
        (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin' AND gym_id = users.gym_id))  -- Admin managing staff in their gym
    );