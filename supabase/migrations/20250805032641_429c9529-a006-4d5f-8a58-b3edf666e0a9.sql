-- Step 1: Create Security Definer Functions to avoid RLS recursion
CREATE OR REPLACE FUNCTION get_current_user_role() 
RETURNS text AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION get_current_user_gym_id() 
RETURNS uuid AS $$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION get_current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION get_current_user_gym_id() TO authenticated;

-- Step 2: Drop the problematic policy and create a new one using the functions
DROP POLICY IF EXISTS "Admins can manage staff users for their gym" ON users;

CREATE POLICY "Admins can manage staff users for their gym" ON users
  FOR ALL
  TO authenticated
  USING (
    (auth.uid() = id) OR  -- Users can manage themselves
    (role = 'staff' AND gym_id = get_current_user_gym_id() AND get_current_user_role() = 'admin')
  )
  WITH CHECK (
    (auth.uid() = id) OR  -- Users can update themselves
    (role = 'staff' AND gym_id = get_current_user_gym_id() AND get_current_user_role() = 'admin')
  );