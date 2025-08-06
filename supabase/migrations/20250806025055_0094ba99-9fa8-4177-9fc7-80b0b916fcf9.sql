-- Force clean recreation of messages table
DROP TABLE IF EXISTS messages CASCADE;

CREATE TABLE messages (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_id uuid NOT NULL,
  recipient_id uuid NULL, -- NULL for group messages
  group_id uuid NULL, -- Reference to groups table
  content text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  thread_id uuid NULL DEFAULT gen_random_uuid(),
  parent_id uuid NULL,
  gym_id uuid NULL
);

-- Enable RLS
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for messages
CREATE POLICY "Users can read individual and group messages" 
ON messages FOR SELECT 
USING (
  gym_id = get_user_gym_id() AND (
    -- Individual messages: user is sender or recipient
    (group_id IS NULL AND (auth.uid() = sender_id OR auth.uid() = recipient_id))
    OR
    -- Group messages: user is a member of the group
    (group_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_members.group_id = messages.group_id 
      AND group_members.user_id = auth.uid()
    ))
  )
);

CREATE POLICY "Users can send individual and group messages" 
ON messages FOR INSERT 
WITH CHECK (
  auth.uid() = sender_id AND 
  gym_id = get_user_gym_id() AND (
    -- Individual messages: must have recipient_id, no group_id
    (group_id IS NULL AND recipient_id IS NOT NULL)
    OR
    -- Group messages: must have group_id, no recipient_id, and user must be member
    (group_id IS NOT NULL AND recipient_id IS NULL AND EXISTS (
      SELECT 1 FROM group_members 
      WHERE group_members.group_id = messages.group_id 
      AND group_members.user_id = auth.uid()
    ))
  )
);

CREATE POLICY "Users can update their received messages" 
ON messages FOR UPDATE 
USING (
  -- Individual messages: user is recipient
  (group_id IS NULL AND auth.uid() = recipient_id)
  OR
  -- Group messages: user is a member of the group
  (group_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM group_members 
    WHERE group_members.group_id = messages.group_id 
    AND group_members.user_id = auth.uid()
  ))
);