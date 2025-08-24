-- Fix staff records and gym data to ensure proper loading
-- First, ensure the gym record exists
INSERT INTO gyms (id, name, code, created_at) 
VALUES ('c9b24f49-378d-4569-befe-e408dda75c50', 'Twirly Tipelts', '1ELQJWOF', now()) 
ON CONFLICT (id) DO UPDATE SET 
  name = EXCLUDED.name,
  code = EXCLUDED.code;

-- Ensure John Cena and John Davidson are properly set as staff for the correct gym
UPDATE users 
SET role = 'staff', gym_id = 'c9b24f49-378d-4569-befe-e408dda75c50'
WHERE id IN ('763beec3-b5a1-43da-8b83-51a4cbabae6b', '669e1122-92c9-4e7b-b19f-d4c3e7e8cb34');

-- Verify the records
SELECT id, first_name, last_name, role, gym_id FROM users 
WHERE gym_id = 'c9b24f49-378d-4569-befe-e408dda75c50' AND role = 'staff';