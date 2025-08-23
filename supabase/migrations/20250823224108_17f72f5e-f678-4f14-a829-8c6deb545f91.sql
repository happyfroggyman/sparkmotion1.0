-- Fix RLS policies to prevent infinite recursion using security definer functions

-- Drop and recreate subscriptions policies
DROP POLICY IF EXISTS "Users can manage their own subscriptions" ON public.subscriptions;

CREATE POLICY "Users can view their own subscriptions" ON public.subscriptions
  FOR SELECT
  TO authenticated
  USING (
    user_id = get_current_user_id()
  );

CREATE POLICY "Users can manage their own subscriptions" ON public.subscriptions
  FOR ALL
  TO authenticated
  USING (
    user_id = get_current_user_id() OR 
    get_current_user_role() = 'admin'
  )
  WITH CHECK (
    user_id = get_current_user_id() OR 
    get_current_user_role() = 'admin'
  );

-- Fix the problematic users table policy that references users within users
DROP POLICY IF EXISTS "Users can view profiles with avatars in their gym" ON public.users;

CREATE POLICY "Users can view profiles with avatars in their gym" ON public.users
  FOR SELECT
  TO authenticated
  USING (
    gym_id = get_current_user_gym_id()
  );