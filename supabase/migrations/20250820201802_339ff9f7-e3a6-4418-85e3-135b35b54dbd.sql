-- Drop existing policies and recreate them to ensure proper staff messaging access
DROP POLICY IF EXISTS "Staff can view messages in their gym" ON messages;
DROP POLICY IF EXISTS "Staff can send individual messages in their gym" ON messages;
DROP POLICY IF EXISTS "Staff can send group messages in their gym" ON messages;
DROP POLICY IF EXISTS "Staff can mark messages as read" ON messages;
DROP POLICY IF EXISTS "Staff can view groups in their gym" ON groups;
DROP POLICY IF EXISTS "Staff can view group memberships in their gym" ON group_members;

-- Staff can view messages in their gym (individual and group messages)
CREATE POLICY "Staff can view messages in their gym" ON messages
  FOR SELECT
  TO authenticated
  USING (
    gym_id = get_current_user_gym_id() AND 
    (
      -- Individual messages where they are sender or recipient
      (group_id IS NULL AND (sender_id = auth.uid() OR recipient_id = auth.uid())) OR
      -- Group messages where they are a member
      (group_id IS NOT NULL AND user_id_is_group_member(auth.uid(), group_id))
    )
  );

-- Staff can send individual messages in their gym
CREATE POLICY "Staff can send individual messages in their gym" ON messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    gym_id = get_current_user_gym_id() AND 
    sender_id = auth.uid() AND
    group_id IS NULL AND
    recipient_id IS NOT NULL
  );

-- Staff can send group messages in their gym
CREATE POLICY "Staff can send group messages in their gym" ON messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    gym_id = get_current_user_gym_id() AND 
    sender_id = auth.uid() AND
    group_id IS NOT NULL AND
    recipient_id IS NULL AND
    user_id_is_group_member(auth.uid(), group_id)
  );

-- Staff can mark messages as read
CREATE POLICY "Staff can mark messages as read" ON messages
  FOR UPDATE
  TO authenticated
  USING (
    gym_id = get_current_user_gym_id() AND
    (
      -- Can mark individual messages as read if they are recipient
      (group_id IS NULL AND recipient_id = auth.uid()) OR
      -- Can mark group messages as read if they are a member
      (group_id IS NOT NULL AND user_id_is_group_member(auth.uid(), group_id))
    )
  );

-- Staff can view groups they are members of in their gym
CREATE POLICY "Staff can view groups in their gym" ON groups
  FOR SELECT
  TO authenticated
  USING (
    gym_id = get_current_user_gym_id() AND
    (
      -- Admin can see all groups
      get_current_user_role() = 'admin' OR
      -- Staff can see groups they are members of
      user_id_is_group_member(auth.uid(), id)
    )
  );

-- Staff can view group memberships in their gym
CREATE POLICY "Staff can view group memberships in their gym" ON group_members
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM groups 
      WHERE groups.id = group_members.group_id 
      AND groups.gym_id = get_current_user_gym_id()
      AND (
        get_current_user_role() = 'admin' OR
        user_id_is_group_member(auth.uid(), groups.id)
      )
    )
  );