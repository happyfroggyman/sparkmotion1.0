-- Fix critical security vulnerability in gym_stripe_accounts table
-- Remove dangerous public access and implement proper role-based security

-- Drop the extremely dangerous policy that allows public access to all Stripe accounts
DROP POLICY IF EXISTS "Edge functions can manage stripe accounts" ON public.gym_stripe_accounts;

-- Drop the overly permissive policy for gym admins
DROP POLICY IF EXISTS "Gym admins can manage their stripe accounts" ON public.gym_stripe_accounts;

-- Create secure, role-based policies for gym_stripe_accounts

-- 1. Only gym admins can view their own gym's Stripe account information
CREATE POLICY "Gym admins can view their stripe account"
ON public.gym_stripe_accounts
FOR SELECT
TO authenticated
USING (
  is_user_admin(auth.uid()) AND 
  gym_id = get_current_user_gym_id()
);

-- 2. Only gym admins can update their own gym's Stripe account status
CREATE POLICY "Gym admins can update their stripe account"  
ON public.gym_stripe_accounts
FOR UPDATE
TO authenticated
USING (
  is_user_admin(auth.uid()) AND
  gym_id = get_current_user_gym_id()
)
WITH CHECK (
  is_user_admin(auth.uid()) AND
  gym_id = get_current_user_gym_id()
);

-- 3. Create a secure service role policy for edge functions only
-- This allows edge functions with service role key to manage Stripe accounts
CREATE POLICY "Service role can manage stripe accounts"
ON public.gym_stripe_accounts
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- 4. Deny all access to anonymous/public users
CREATE POLICY "Deny public access to stripe accounts"
ON public.gym_stripe_accounts  
FOR ALL
TO anon, public
USING (false)
WITH CHECK (false);

-- Add comments for clarity
COMMENT ON POLICY "Gym admins can view their stripe account" ON public.gym_stripe_accounts IS 
'Allows gym administrators to view only their own gym Stripe account information';

COMMENT ON POLICY "Service role can manage stripe accounts" ON public.gym_stripe_accounts IS 
'Allows edge functions with service role key to manage Stripe accounts for payment processing';