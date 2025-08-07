-- Fix infinite recursion in messages table RLS policies
-- The issue is likely in the messages policies that check group_members recursively

-- First, let's update the messages table policies to avoid recursion
DROP POLICY IF EXISTS "Users can read individual and group messages" ON public.messages;
DROP POLICY IF EXISTS "Users can send individual and group messages" ON public.messages;
DROP POLICY IF EXISTS "Users can update their received messages" ON public.messages;

-- Create new simplified policies that avoid recursion by using security definer functions
CREATE POLICY "Users can read individual and group messages" ON public.messages
  FOR SELECT
  TO authenticated
  USING (
    (gym_id = get_current_user_gym_id()) AND 
    (
      -- Individual messages: user is sender or recipient
      (group_id IS NULL AND (auth.uid() = sender_id OR auth.uid() = recipient_id)) OR
      -- Group messages: user is in the group (avoid recursion by using direct query)
      (group_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.group_members gm 
        WHERE gm.group_id = messages.group_id 
        AND gm.user_id = auth.uid()
      ))
    )
  );

CREATE POLICY "Users can send individual and group messages" ON public.messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.uid() = sender_id) AND 
    (gym_id = get_current_user_gym_id()) AND 
    (
      -- Individual messages: must have recipient
      (group_id IS NULL AND recipient_id IS NOT NULL) OR
      -- Group messages: must be in the group and no recipient
      (group_id IS NOT NULL AND recipient_id IS NULL AND EXISTS (
        SELECT 1 FROM public.group_members gm 
        WHERE gm.group_id = messages.group_id 
        AND gm.user_id = auth.uid()
      ))
    )
  );

CREATE POLICY "Users can update their received messages" ON public.messages
  FOR UPDATE
  TO authenticated
  USING (
    -- Individual messages: only recipient can update (mark as read)
    (group_id IS NULL AND auth.uid() = recipient_id) OR
    -- Group messages: any group member can update
    (group_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.group_members gm 
      WHERE gm.group_id = messages.group_id 
      AND gm.user_id = auth.uid()
    ))
  );

-- Also ensure the group_members policies are clean and avoid any potential circular references
DROP POLICY IF EXISTS "Users can view their group memberships" ON public.group_members;

CREATE POLICY "Users can view their group memberships" ON public.group_members
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Fix search_path issues in our security definer functions
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_current_user_gym_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$$;