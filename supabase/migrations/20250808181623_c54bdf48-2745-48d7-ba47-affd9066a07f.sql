-- Fix group_members RLS policy recursion issue
-- Drop existing problematic policy
DROP POLICY IF EXISTS "Admins can manage group members" ON public.group_members;

-- Create new policy using security definer functions to avoid recursion
CREATE POLICY "Admins can manage group members" ON public.group_members
  FOR ALL
  TO authenticated
  USING (
    get_current_user_role() = 'admin' AND 
    EXISTS (
      SELECT 1 FROM public.groups 
      WHERE id = group_id 
      AND gym_id = get_current_user_gym_id()
    )
  )
  WITH CHECK (
    get_current_user_role() = 'admin' AND 
    EXISTS (
      SELECT 1 FROM public.groups 
      WHERE id = group_id 
      AND gym_id = get_current_user_gym_id()
    )
  );

-- Also update the messages policy to be more efficient and avoid recursion
DROP POLICY IF EXISTS "Users can read individual and group messages" ON public.messages;
DROP POLICY IF EXISTS "Users can send individual and group messages" ON public.messages;
DROP POLICY IF EXISTS "Users can update their received messages" ON public.messages;

-- Create simplified messages policies
CREATE POLICY "Users can read messages for their gym" ON public.messages
  FOR SELECT
  TO authenticated
  USING (
    gym_id = get_current_user_gym_id() AND (
      -- Individual messages
      (group_id IS NULL AND (sender_id = auth.uid() OR recipient_id = auth.uid())) OR
      -- Group messages (check membership directly)
      (group_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.group_members gm 
        WHERE gm.group_id = messages.group_id AND gm.user_id = auth.uid()
      ))
    )
  );

CREATE POLICY "Users can send messages in their gym" ON public.messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id AND 
    gym_id = get_current_user_gym_id() AND (
      -- Individual messages
      (group_id IS NULL AND recipient_id IS NOT NULL) OR
      -- Group messages (check membership)
      (group_id IS NOT NULL AND recipient_id IS NULL AND EXISTS (
        SELECT 1 FROM public.group_members gm 
        WHERE gm.group_id = messages.group_id AND gm.user_id = auth.uid()
      ))
    )
  );

CREATE POLICY "Users can update their received messages" ON public.messages
  FOR UPDATE
  TO authenticated
  USING (
    gym_id = get_current_user_gym_id() AND (
      -- Individual messages (can update if recipient)
      (group_id IS NULL AND auth.uid() = recipient_id) OR
      -- Group messages (can update if group member)
      (group_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.group_members gm 
        WHERE gm.group_id = messages.group_id AND gm.user_id = auth.uid()
      ))
    )
  );