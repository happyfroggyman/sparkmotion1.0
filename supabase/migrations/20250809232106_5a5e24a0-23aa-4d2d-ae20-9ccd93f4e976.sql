-- Create chat_logs table for storing AI assistant conversation history
CREATE TABLE IF NOT EXISTS public.chat_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender text NOT NULL CHECK (sender IN ('user', 'assistant')),
  message text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.chat_logs ENABLE ROW LEVEL SECURITY;

-- Create policies for chat_logs
CREATE POLICY "Users can view their own chat history" ON public.chat_logs
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own chat messages" ON public.chat_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_chat_logs_user_id_created_at ON public.chat_logs(user_id, created_at);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_chat_logs_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_chat_logs_updated_at
  BEFORE UPDATE ON public.chat_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_chat_logs_updated_at();

-- Grant necessary permissions
GRANT SELECT, INSERT ON public.chat_logs TO authenticated;