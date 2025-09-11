-- Check current RLS policies and add debugging support
-- First, let's add a more comprehensive RLS policy for subscriptions that handles edge cases

-- Drop existing policies to recreate them with better error handling
DROP POLICY IF EXISTS "subscriptions_insert_policy" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_select_policy" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_update_policy" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_delete_policy" ON public.subscriptions;

-- Create comprehensive policies for subscriptions
-- Allow authenticated users to insert their own subscriptions
CREATE POLICY "Users can insert their own subscriptions" 
ON public.subscriptions 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Allow users to view their own subscriptions
CREATE POLICY "Users can view their own subscriptions" 
ON public.subscriptions 
FOR SELECT 
TO authenticated
USING (auth.uid() = user_id);

-- Allow users to update their own subscriptions
CREATE POLICY "Users can update their own subscriptions" 
ON public.subscriptions 
FOR UPDATE 
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Allow users to delete their own subscriptions
CREATE POLICY "Users can delete their own subscriptions" 
ON public.subscriptions 
FOR DELETE 
TO authenticated
USING (auth.uid() = user_id);

-- Allow service role to manage all subscriptions (for edge functions)
CREATE POLICY "Service role can manage all subscriptions" 
ON public.subscriptions 
FOR ALL 
TO service_role
USING (true)
WITH CHECK (true);