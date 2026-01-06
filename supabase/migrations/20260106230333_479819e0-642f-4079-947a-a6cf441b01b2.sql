-- Allow admins to upload profile photos for their gym members
CREATE POLICY "Admins can upload profile photos for their gym members"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'profile-photos'
  AND EXISTS (
    SELECT 1 FROM public.users admin_user
    WHERE admin_user.id = auth.uid()
    AND admin_user.role = 'admin'
    AND admin_user.gym_id = (
      SELECT gym_id FROM public.users 
      WHERE id::text = (storage.foldername(name))[1]
    )
  )
);

-- Allow admins to update profile photos for their gym members
CREATE POLICY "Admins can update profile photos for their gym members"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'profile-photos'
  AND EXISTS (
    SELECT 1 FROM public.users admin_user
    WHERE admin_user.id = auth.uid()
    AND admin_user.role = 'admin'
    AND admin_user.gym_id = (
      SELECT gym_id FROM public.users 
      WHERE id::text = (storage.foldername(name))[1]
    )
  )
);

-- Allow admins to delete profile photos for their gym members
CREATE POLICY "Admins can delete profile photos for their gym members"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'profile-photos'
  AND EXISTS (
    SELECT 1 FROM public.users admin_user
    WHERE admin_user.id = auth.uid()
    AND admin_user.role = 'admin'
    AND admin_user.gym_id = (
      SELECT gym_id FROM public.users 
      WHERE id::text = (storage.foldername(name))[1]
    )
  )
);