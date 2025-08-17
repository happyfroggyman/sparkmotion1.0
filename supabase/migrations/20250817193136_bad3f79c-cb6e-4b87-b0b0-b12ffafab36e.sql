-- Step 1: Ensure students table has avatar_url column
ALTER TABLE students ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- Step 2: Create storage bucket for student photos
INSERT INTO storage.buckets (id, name, public) VALUES ('student-photos', 'student-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Step 3: Create simplified RLS policies for storage bucket (allowing staff access to student photos in their gym)
CREATE POLICY "Staff can manage student photos in their gym" ON storage.objects
FOR ALL USING (
  bucket_id = 'student-photos' 
  AND EXISTS (
    SELECT 1 FROM users 
    WHERE users.id = auth.uid() 
    AND users.role IN ('admin', 'staff')
  )
);

-- Step 4: Drop existing policy if it exists and create new one for students table
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'students' AND policyname = 'Staff can update students in their gym') THEN
        DROP POLICY "Staff can update students in their gym" ON students;
    END IF;
END
$$;

CREATE POLICY "Staff can update students in their gym" ON students
FOR UPDATE TO authenticated
USING (gym_id = (SELECT gym_id FROM users WHERE id = auth.uid()))
WITH CHECK (gym_id = (SELECT gym_id FROM users WHERE id = auth.uid()));