-- Check if groups table exists and create if missing
CREATE TABLE IF NOT EXISTS public.groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  creator_id UUID NOT NULL,
  gym_id UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Check if group_members table exists and create if missing
CREATE TABLE IF NOT EXISTS public.group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE NOT NULL,
  user_id UUID NOT NULL,
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(group_id, user_id)
);

-- Add group_id column to messages if it doesn't exist
ALTER TABLE public.messages 
ADD COLUMN IF NOT EXISTS group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE;

-- Enable RLS on new tables
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;

-- Drop existing policies to recreate them properly
DROP POLICY IF EXISTS "Admins can create groups for their gym" ON public.groups;
DROP POLICY IF EXISTS "Group members can view groups" ON public.groups;
DROP POLICY IF EXISTS "Admins can update their groups" ON public.groups;
DROP POLICY IF EXISTS "Admins can delete their groups" ON public.groups;
DROP POLICY IF EXISTS "Admins can manage group members" ON public.group_members;
DROP POLICY IF EXISTS "Users can view their group memberships" ON public.group_members;

-- Create policies for groups table
CREATE POLICY "Admins can create groups for their gym" 
ON public.groups 
FOR INSERT 
WITH CHECK (
  gym_id = get_user_gym_id() AND 
  get_current_user_role() = 'admin'
);

CREATE POLICY "Admins can update their groups" 
ON public.groups 
FOR UPDATE 
USING (
  gym_id = get_user_gym_id() AND 
  get_current_user_role() = 'admin'
);

CREATE POLICY "Admins can delete their groups" 
ON public.groups 
FOR DELETE 
USING (
  gym_id = get_user_gym_id() AND 
  get_current_user_role() = 'admin'
);

CREATE POLICY "Group members can view groups" 
ON public.groups 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.group_members 
    WHERE group_members.group_id = groups.id 
    AND group_members.user_id = auth.uid()
  ) OR 
  get_current_user_role() = 'admin'
);

-- Create policies for group_members table
CREATE POLICY "Admins can manage group members" 
ON public.group_members 
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.groups g
    WHERE g.id = group_members.group_id 
    AND g.gym_id = get_user_gym_id() 
    AND get_current_user_role() = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.groups g
    WHERE g.id = group_members.group_id 
    AND g.gym_id = get_user_gym_id() 
    AND get_current_user_role() = 'admin'
  )
);

CREATE POLICY "Users can view their group memberships" 
ON public.group_members 
FOR SELECT 
USING (user_id = auth.uid());

-- Update messages RLS policy to handle both individual and group messages
DROP POLICY IF EXISTS "Users can read individual and group messages" ON public.messages;
DROP POLICY IF EXISTS "Users can send individual and group messages" ON public.messages;
DROP POLICY IF EXISTS "Users can update their received messages" ON public.messages;

CREATE POLICY "Users can read individual and group messages" 
ON public.messages 
FOR SELECT 
USING (
  gym_id = get_user_gym_id() AND (
    -- Individual messages where I'm sender or recipient
    (group_id IS NULL AND (auth.uid() = sender_id OR auth.uid() = recipient_id)) OR
    -- Group messages where I'm a member
    (group_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.group_members 
      WHERE group_members.group_id = messages.group_id 
      AND group_members.user_id = auth.uid()
    ))
  )
);

CREATE POLICY "Users can send individual and group messages" 
ON public.messages 
FOR INSERT 
WITH CHECK (
  auth.uid() = sender_id AND 
  gym_id = get_user_gym_id() AND (
    -- Individual message: recipient_id must be set, group_id must be null
    (group_id IS NULL AND recipient_id IS NOT NULL) OR
    -- Group message: group_id must be set, recipient_id must be null, and user must be group member
    (group_id IS NOT NULL AND recipient_id IS NULL AND EXISTS (
      SELECT 1 FROM public.group_members 
      WHERE group_members.group_id = messages.group_id 
      AND group_members.user_id = auth.uid()
    ))
  )
);

CREATE POLICY "Users can update their received messages" 
ON public.messages 
FOR UPDATE 
USING (
  -- Individual messages: can update if I'm the recipient
  (group_id IS NULL AND auth.uid() = recipient_id) OR
  -- Group messages: can update if I'm a member
  (group_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.group_members 
    WHERE group_members.group_id = messages.group_id 
    AND group_members.user_id = auth.uid()
  ))
);