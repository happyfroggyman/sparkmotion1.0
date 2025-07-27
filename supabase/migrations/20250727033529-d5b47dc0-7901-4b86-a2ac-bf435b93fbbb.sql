-- Add thread support to messages table
ALTER TABLE public.messages 
ADD COLUMN thread_id UUID DEFAULT gen_random_uuid(),
ADD COLUMN parent_id UUID REFERENCES public.messages(id) ON DELETE SET NULL;

-- Update existing messages to have thread_id if null
UPDATE public.messages 
SET thread_id = gen_random_uuid() 
WHERE thread_id IS NULL;

-- Create index for thread performance
CREATE INDEX idx_messages_thread_id ON public.messages(thread_id);

-- Update RLS policies to be more permissive for gym users
DROP POLICY IF EXISTS "Users can view messages they sent or received" ON public.messages;
DROP POLICY IF EXISTS "Users can send messages" ON public.messages;
DROP POLICY IF EXISTS "Users can update messages they received (mark as read)" ON public.messages;

-- Create better RLS policies for chat functionality
CREATE POLICY "Users can read messages in their gym" 
ON public.messages 
FOR SELECT 
USING (
  gym_id IN (
    SELECT gym_id FROM public.users WHERE id = auth.uid()
  ) AND (
    auth.uid() = sender_id OR auth.uid() = recipient_id
  )
);

CREATE POLICY "Users can send messages in their gym" 
ON public.messages 
FOR INSERT 
WITH CHECK (
  auth.uid() = sender_id AND
  gym_id IN (
    SELECT gym_id FROM public.users WHERE id = auth.uid()
  )
);

CREATE POLICY "Users can update their received messages" 
ON public.messages 
FOR UPDATE 
USING (auth.uid() = recipient_id);

-- Insert sample threaded messages for testing
DO $$
DECLARE
    admin_id UUID;
    parent_id UUID;
    staff_id UUID;
    gym_id UUID;
    thread_uuid UUID := gen_random_uuid();
BEGIN
    -- Get user IDs
    SELECT id INTO admin_id FROM public.users WHERE role = 'admin' LIMIT 1;
    SELECT id INTO parent_id FROM public.users WHERE role = 'parent' LIMIT 1;
    SELECT id INTO staff_id FROM public.users WHERE role = 'staff' LIMIT 1;
    SELECT id INTO gym_id FROM public.gyms LIMIT 1;
    
    -- Only insert if we have the required users
    IF admin_id IS NOT NULL AND parent_id IS NOT NULL AND gym_id IS NOT NULL THEN
        -- Insert first message in thread
        INSERT INTO public.messages (sender_id, recipient_id, content, gym_id, thread_id, read)
        VALUES (admin_id, parent_id, 'Hello! Welcome to our gym.', gym_id, thread_uuid, false);
        
        -- Insert reply in same thread
        INSERT INTO public.messages (sender_id, recipient_id, content, gym_id, thread_id, read)
        VALUES (parent_id, admin_id, 'Thank you! Excited to be here.', gym_id, thread_uuid, false);
    END IF;
    
    -- Create another thread if staff exists
    IF staff_id IS NOT NULL AND parent_id IS NOT NULL AND gym_id IS NOT NULL THEN
        thread_uuid := gen_random_uuid();
        INSERT INTO public.messages (sender_id, recipient_id, content, gym_id, thread_id, read)
        VALUES (staff_id, parent_id, 'Your child did great in class today!', gym_id, thread_uuid, false);
    END IF;
END $$;