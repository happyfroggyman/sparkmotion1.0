-- Drop the existing foreign key constraint that prevents gym deletion
ALTER TABLE skills DROP CONSTRAINT IF EXISTS skills_gym_id_fkey;

-- Recreate the foreign key constraint with CASCADE delete behavior
-- This will automatically delete all associated skills when a gym is deleted
ALTER TABLE skills ADD CONSTRAINT skills_gym_id_fkey 
FOREIGN KEY (gym_id) REFERENCES gyms(id) ON DELETE CASCADE;