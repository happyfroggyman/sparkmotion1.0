-- Fix infinite recursion in subscriptions and related RLS policies
-- Step 1: Create additional security definer functions that bypass RLS recursion

CREATE OR REPLACE FUNCTION public.get_current_user_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT auth.uid();
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION public.get_current_user_id() TO authenticated;

-- Step 2: Update subscriptions table RLS policies to prevent recursion
-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Admins can manage subscriptions" ON public.subscriptions;

-- Create new safe RLS policies using security definer functions
CREATE POLICY "Users can view their subscriptions" ON public.subscriptions
  FOR SELECT
  TO authenticated
  USING (
    user_id = public.get_current_user_id()
  );

CREATE POLICY "Admins can manage subscriptions" ON public.subscriptions
  FOR ALL
  TO authenticated
  USING (
    (user_id = public.get_current_user_id()) OR
    (public.get_current_user_role() = 'admin' AND 
     user_id IN (SELECT id FROM public.users WHERE gym_id = public.get_current_user_gym_id()))
  )
  WITH CHECK (
    (user_id = public.get_current_user_id()) OR
    (public.get_current_user_role() = 'admin' AND 
     user_id IN (SELECT id FROM public.users WHERE gym_id = public.get_current_user_gym_id()))
  );

-- Step 3: Update other potentially problematic RLS policies
-- Fix any remaining recursive policies on related tables

-- Update group_members policies to use security definer functions
DROP POLICY IF EXISTS "Staff can view group memberships in their gym" ON public.group_members;
CREATE POLICY "Staff can view group memberships in their gym" ON public.group_members
  FOR SELECT
  TO authenticated
  USING (
    (user_id = public.get_current_user_id()) OR
    (EXISTS (
      SELECT 1 FROM public.groups 
      WHERE groups.id = group_members.group_id 
      AND groups.gym_id = public.get_current_user_gym_id()
      AND public.get_current_user_role() IN ('admin', 'staff')
    ))
  );

-- Update messages policies to use security definer functions  
DROP POLICY IF EXISTS "Staff can view messages in their gym" ON public.messages;
CREATE POLICY "Staff can view messages in their gym" ON public.messages
  FOR SELECT
  TO authenticated
  USING (
    (gym_id = public.get_current_user_gym_id()) AND
    (
      ((group_id IS NULL) AND ((sender_id = public.get_current_user_id()) OR (recipient_id = public.get_current_user_id()))) OR
      ((group_id IS NOT NULL) AND public.user_id_is_group_member(public.get_current_user_id(), group_id))
    )
  );