-- Add preferred_processor column to gyms table
ALTER TABLE gyms ADD COLUMN IF NOT EXISTS preferred_processor TEXT DEFAULT 'stripe' CHECK (preferred_processor IN ('stripe', 'paypal'));

-- Update RLS policies for gyms table
CREATE POLICY IF NOT EXISTS "Admins can update gym processor" ON gyms
  FOR UPDATE
  TO authenticated
  USING (id = (SELECT gym_id FROM users WHERE id = auth.uid()) AND (SELECT role FROM users WHERE id = auth.uid()) = 'admin')
  WITH CHECK (id = (SELECT gym_id FROM users WHERE id = auth.uid()));