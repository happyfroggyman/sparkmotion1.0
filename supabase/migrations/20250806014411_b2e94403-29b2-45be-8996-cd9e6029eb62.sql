-- Create groups table
CREATE TABLE IF NOT EXISTS public.groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  creator_id UUID NOT NULL,
  gym_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on groups
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;

-- Create group_members table
CREATE TABLE IF NOT EXISTS public.group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE NOT NULL,
  user_id UUID NOT NULL,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(group_id, user_id)
);

-- Enable RLS on group_members
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;

-- Add group_id column to messages table if it doesn't exist
ALTER TABLE public.messages 
ADD COLUMN IF NOT EXISTS group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE;

-- Create policies for groups
CREATE POLICY "Admins can create groups for their gym" ON public.groups
  FOR INSERT
  TO authenticated
  WITH CHECK (
    gym_id = get_user_gym_id() AND
    get_current_user_role() = 'admin'
  );

CREATE POLICY "Group members can view groups" ON public.groups
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.group_members WHERE group_id = id AND user_id = auth.uid()) OR
    get_current_user_role() = 'admin'
  );

CREATE POLICY "Admins can update their groups" ON public.groups
  FOR UPDATE
  TO authenticated
  USING (
    gym_id = get_user_gym_id() AND
    get_current_user_role() = 'admin'
  );

CREATE POLICY "Admins can delete their groups" ON public.groups
  FOR DELETE
  TO authenticated
  USING (
    gym_id = get_user_gym_id() AND
    get_current_user_role() = 'admin'
  );

-- Create policies for group_members
CREATE POLICY "Admins can manage group members" ON public.group_members
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.groups g 
      WHERE g.id = group_id 
      AND g.gym_id = get_user_gym_id() 
      AND get_current_user_role() = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.groups g 
      WHERE g.id = group_id 
      AND g.gym_id = get_user_gym_id() 
      AND get_current_user_role() = 'admin'
    )
  );

CREATE POLICY "Users can view their group memberships" ON public.group_members
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Update messages RLS policy to handle groups
DROP POLICY IF EXISTS "Users can read messages in their gym" ON public.messages;
DROP POLICY IF EXISTS "Users can send messages in their gym" ON public.messages;
DROP POLICY IF EXISTS "Users can update their received messages" ON public.messages;

CREATE POLICY "Users can read individual and group messages" ON public.messages
  FOR SELECT
  TO authenticated
  USING (
    gym_id = get_user_gym_id() AND (
      (group_id IS NULL AND (auth.uid() = sender_id OR auth.uid() = recipient_id)) OR
      (group_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.group_members 
        WHERE group_id = messages.group_id AND user_id = auth.uid()
      ))
    )
  );

CREATE POLICY "Users can send individual and group messages" ON public.messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id AND 
    gym_id = get_user_gym_id() AND (
      (group_id IS NULL AND recipient_id IS NOT NULL) OR
      (group_id IS NOT NULL AND recipient_id IS NULL AND EXISTS (
        SELECT 1 FROM public.group_members 
        WHERE group_id = messages.group_id AND user_id = auth.uid()
      ))
    )
  );

CREATE POLICY "Users can update their received messages" ON public.messages
  FOR UPDATE
  TO authenticated
  USING (
    (group_id IS NULL AND auth.uid() = recipient_id) OR
    (group_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.group_members 
      WHERE group_id = messages.group_id AND user_id = auth.uid()
    ))
  );