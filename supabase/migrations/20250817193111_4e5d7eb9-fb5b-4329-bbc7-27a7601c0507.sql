-- Step 1: Ensure students table has avatar_url column
ALTER TABLE students ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- Step 2: Create storage bucket for student photos
INSERT INTO storage.buckets (id, name, public) VALUES ('student-photos', 'student-photos', true)
ON CONFLICT (id) DO NOTHING;

-- Step 3: Create RLS policies for storage bucket
CREATE POLICY "Staff can view student photos in their gym" ON storage.objects
FOR SELECT USING (
  bucket_id = 'student-photos' 
  AND EXISTS (
    SELECT 1 FROM students s 
    JOIN users u ON u.gym_id = s.gym_id 
    WHERE u.id = auth.uid() 
    AND (storage.foldername(name))[1] = s.id::text
  )
);

CREATE POLICY "Staff can upload student photos in their gym" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'student-photos' 
  AND EXISTS (
    SELECT 1 FROM students s 
    JOIN users u ON u.gym_id = s.gym_id 
    WHERE u.id = auth.uid() 
    AND (storage.foldername(name))[1] = s.id::text
  )
);

CREATE POLICY "Staff can update student photos in their gym" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'student-photos' 
  AND EXISTS (
    SELECT 1 FROM students s 
    JOIN users u ON u.gym_id = s.gym_id 
    WHERE u.id = auth.uid() 
    AND (storage.foldername(name))[1] = s.id::text
  )
);

CREATE POLICY "Staff can delete student photos in their gym" ON storage.objects
FOR DELETE USING (
  bucket_id = 'student-photos' 
  AND EXISTS (
    SELECT 1 FROM students s 
    JOIN users u ON u.gym_id = s.gym_id 
    WHERE u.id = auth.uid() 
    AND (storage.foldername(name))[1] = s.id::text
  )
);

-- Step 4: Update RLS policy for students table to allow avatar_url updates
CREATE POLICY IF NOT EXISTS "Staff can update students in their gym" ON students
FOR UPDATE TO authenticated
USING (gym_id = (SELECT gym_id FROM users WHERE id = auth.uid()))
WITH CHECK (gym_id = (SELECT gym_id FROM users WHERE id = auth.uid()));