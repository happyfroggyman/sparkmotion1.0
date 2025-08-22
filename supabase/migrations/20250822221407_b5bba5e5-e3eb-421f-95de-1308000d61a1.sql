-- Enable real-time on messages table for live updates
ALTER TABLE public.messages REPLICA IDENTITY FULL;

-- Add messages table to realtime publication if not already added
DO $$
BEGIN
  -- Check if messages table is already in the publication
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' 
    AND tablename = 'messages'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
  END IF;
END $$;