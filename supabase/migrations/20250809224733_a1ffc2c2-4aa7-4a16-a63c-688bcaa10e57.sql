-- Fix infinite recursion in group_members and messages RLS policies

-- The security definer functions already exist, so let's update the problematic policies

-- Drop and recreate the group_members policies to avoid recursion
DROP POLICY IF EXISTS "Admins can manage group members" ON group_members;
DROP POLICY IF EXISTS "Users can view their group memberships" ON group_members;

-- Create non-recursive policies for group_members
CREATE POLICY "Admins can manage group members" ON group_members
    FOR ALL
    TO authenticated
    USING (
        get_current_user_role() = 'admin' AND 
        EXISTS (
            SELECT 1 FROM groups 
            WHERE groups.id = group_members.group_id 
            AND groups.gym_id = get_current_user_gym_id()
        )
    )
    WITH CHECK (
        get_current_user_role() = 'admin' AND 
        EXISTS (
            SELECT 1 FROM groups 
            WHERE groups.id = group_members.group_id 
            AND groups.gym_id = get_current_user_gym_id()
        )
    );

CREATE POLICY "Users can view their group memberships" ON group_members
    FOR SELECT
    TO authenticated
    USING (user_id = auth.uid());

-- Update messages policies to avoid recursion with group_members
DROP POLICY IF EXISTS "Users can read messages for their gym" ON messages;
DROP POLICY IF EXISTS "Users can send messages in their gym" ON messages;
DROP POLICY IF EXISTS "Users can update their received messages" ON messages;

-- Simplified messages policies that avoid recursion
CREATE POLICY "Users can read messages for their gym" ON messages
    FOR SELECT
    TO authenticated
    USING (
        gym_id = get_current_user_gym_id() AND (
            -- Direct messages
            (group_id IS NULL AND (sender_id = auth.uid() OR recipient_id = auth.uid())) OR
            -- Group messages - user must be a member
            (group_id IS NOT NULL AND user_id_is_group_member(auth.uid(), group_id))
        )
    );

CREATE POLICY "Users can send messages in their gym" ON messages
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.uid() = sender_id AND 
        gym_id = get_current_user_gym_id() AND (
            -- Direct messages
            (group_id IS NULL AND recipient_id IS NOT NULL) OR
            -- Group messages - user must be a member
            (group_id IS NOT NULL AND recipient_id IS NULL AND user_id_is_group_member(auth.uid(), group_id))
        )
    );

CREATE POLICY "Users can update their received messages" ON messages
    FOR UPDATE
    TO authenticated
    USING (
        gym_id = get_current_user_gym_id() AND (
            -- Direct messages - can update if recipient
            (group_id IS NULL AND auth.uid() = recipient_id) OR
            -- Group messages - can update if group member
            (group_id IS NOT NULL AND user_id_is_group_member(auth.uid(), group_id))
        )
    );

-- Create a helper function to check group membership without recursion
CREATE OR REPLACE FUNCTION user_id_is_group_member(user_uuid uuid, group_uuid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
    SELECT EXISTS(
        SELECT 1 
        FROM group_members 
        WHERE user_id = user_uuid AND group_id = group_uuid
    );
$$;

GRANT EXECUTE ON FUNCTION user_id_is_group_member(uuid, uuid) TO authenticated;