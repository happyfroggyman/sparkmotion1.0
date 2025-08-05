-- Step 1: Check if registrations table exists, create if not
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'registrations') THEN
    CREATE TABLE registrations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      student_id UUID REFERENCES students(id) NOT NULL,
      event_id UUID REFERENCES events(id) NOT NULL,
      gym_id UUID REFERENCES gyms(id) NOT NULL,
      registration_date TIMESTAMPTZ DEFAULT NOW(),
      status TEXT DEFAULT 'registered'
    );

    -- Enable RLS
    ALTER TABLE registrations ENABLE ROW LEVEL SECURITY;

    -- Create RLS policies using our security definer functions
    CREATE POLICY "Admins can manage registrations for their gym" ON registrations
      FOR ALL
      TO authenticated
      USING (gym_id = get_current_user_gym_id())
      WITH CHECK (gym_id = get_current_user_gym_id());
  END IF;
END $$;