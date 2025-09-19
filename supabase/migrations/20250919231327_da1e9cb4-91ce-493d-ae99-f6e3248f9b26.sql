-- Make message-media bucket public to fix image loading issues
UPDATE storage.buckets 
SET public = true 
WHERE id = 'message-media';