-- Fix the infinite recursion in RLS policy by using a security definer function
-- First, create a security definer function to get user's gym_id
CREATE OR REPLACE FUNCTION public.get_user_gym_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$$;

-- Drop the problematic policy
DROP POLICY IF EXISTS "Users can read other users in the same gym" ON users;

-- Create a new policy using the security definer function to avoid recursion
CREATE POLICY "Users can read other users in the same gym" ON users
  FOR SELECT
  TO authenticated
  USING (gym_id = public.get_user_gym_id());