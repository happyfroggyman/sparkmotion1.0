-- Create message-media storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('message-media', 'message-media', false);

-- Create storage policies for message media
CREATE POLICY "Users can view message media from their gym" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'message-media' 
  AND auth.uid()::text = (storage.foldername(name))[1]
  AND EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = auth.uid() 
    AND gym_id = ((storage.foldername(name))[2])::uuid
  )
);

CREATE POLICY "Users can upload message media to their gym folder" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'message-media' 
  AND auth.uid()::text = (storage.foldername(name))[1]
  AND EXISTS (
    SELECT 1 FROM public.users 
    WHERE id = auth.uid() 
    AND gym_id = ((storage.foldername(name))[2])::uuid
  )
);

CREATE POLICY "Users can delete their own message media" 
ON storage.objects 
FOR DELETE 
USING (
  bucket_id = 'message-media' 
  AND auth.uid()::text = (storage.foldername(name))[1]
);

-- Add media fields to messages table
ALTER TABLE public.messages 
ADD COLUMN media_type text,
ADD COLUMN media_url text,
ADD COLUMN media_filename text,
ADD COLUMN media_size integer,
ADD COLUMN thumbnail_url text;