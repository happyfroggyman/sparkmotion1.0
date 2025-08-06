-- Clean up and restructure the messages table for proper group messaging

-- First, let's see what we have and clean up duplicates
DO $$
BEGIN
  -- Check if the table has the old structure and clean it up
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'messages' AND column_name = 'topic') THEN
    -- Drop and recreate the messages table with proper structure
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
  END IF;
  
  -- Ensure groups table exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'groups') THEN
    CREATE TABLE groups (
      id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
      name text NOT NULL,
      creator_id uuid NOT NULL,
      gym_id uuid NOT NULL,
      created_at timestamp with time zone DEFAULT now()
    );
    
    ALTER TABLE groups ENABLE ROW LEVEL SECURITY;
    
    CREATE POLICY "Admins can create groups for their gym" 
    ON groups FOR INSERT 
    WITH CHECK (gym_id = get_user_gym_id() AND get_current_user_role() = 'admin');
    
    CREATE POLICY "Admins can update their groups" 
    ON groups FOR UPDATE 
    USING (gym_id = get_user_gym_id() AND get_current_user_role() = 'admin');
    
    CREATE POLICY "Admins can delete their groups" 
    ON groups FOR DELETE 
    USING (gym_id = get_user_gym_id() AND get_current_user_role() = 'admin');
    
    CREATE POLICY "Group members can view groups" 
    ON groups FOR SELECT 
    USING (
      EXISTS (
        SELECT 1 FROM group_members 
        WHERE group_members.group_id = groups.id 
        AND group_members.user_id = auth.uid()
      ) OR get_current_user_role() = 'admin'
    );
  END IF;
  
  -- Ensure group_members table exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'group_members') THEN
    CREATE TABLE group_members (
      id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
      group_id uuid NOT NULL,
      user_id uuid NOT NULL,
      joined_at timestamp with time zone DEFAULT now(),
      UNIQUE(group_id, user_id)
    );
    
    ALTER TABLE group_members ENABLE ROW LEVEL SECURITY;
    
    CREATE POLICY "Admins can manage group members" 
    ON group_members FOR ALL 
    USING (
      EXISTS (
        SELECT 1 FROM groups g 
        WHERE g.id = group_members.group_id 
        AND g.gym_id = get_user_gym_id() 
        AND get_current_user_role() = 'admin'
      )
    )
    WITH CHECK (
      EXISTS (
        SELECT 1 FROM groups g 
        WHERE g.id = group_members.group_id 
        AND g.gym_id = get_user_gym_id() 
        AND get_current_user_role() = 'admin'
      )
    );
    
    CREATE POLICY "Users can view their group memberships" 
    ON group_members FOR SELECT 
    USING (user_id = auth.uid());
  END IF;
END $$;