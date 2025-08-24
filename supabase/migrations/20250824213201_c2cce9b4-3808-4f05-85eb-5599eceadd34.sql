-- Ensure RLS policies allow admin to view staff in their gym
DO $$
BEGIN
    -- Drop existing policies that might be conflicting
    DROP POLICY IF EXISTS "Admins can view staff in their gym" ON users;
    DROP POLICY IF EXISTS "Gym staff can view users for their gym" ON users;
    
    -- Create comprehensive policy for admins to view all users in their gym
    CREATE POLICY "Admins can view all gym users" ON users
      FOR SELECT
      TO authenticated
      USING (
        gym_id = get_current_user_gym_id() OR
        id = auth.uid()
      );
      
    -- Create policy for staff to view users in their gym  
    CREATE POLICY "Staff can view gym users" ON users
      FOR SELECT
      TO authenticated
      USING (
        (gym_id = get_current_user_gym_id() AND get_current_user_role() IN ('admin', 'staff')) OR
        id = auth.uid()
      );
      
END $$;