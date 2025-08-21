-- Add policy for parents to view their gym's Stripe account status 
-- This is needed for payment processing functionality in the parent portal

CREATE POLICY "Parents can view their gym stripe account status"
ON public.gym_stripe_accounts
FOR SELECT
TO authenticated
USING (
  get_user_role_safe(auth.uid()) = 'parent' AND
  gym_id = get_current_user_gym_id()
);