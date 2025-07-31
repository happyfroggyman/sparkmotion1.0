-- Create gym_stripe_accounts table for Stripe Connect
CREATE TABLE public.gym_stripe_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  stripe_account_id TEXT NOT NULL UNIQUE,
  onboarding_completed BOOLEAN DEFAULT false,
  payouts_enabled BOOLEAN DEFAULT false,
  account_status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.gym_stripe_accounts ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Gym admins can manage their stripe accounts" ON public.gym_stripe_accounts
  FOR ALL
  USING (gym_id IN (SELECT gym_id FROM public.users WHERE id = auth.uid()))
  WITH CHECK (gym_id IN (SELECT gym_id FROM public.users WHERE id = auth.uid()));

-- Add stripe_payment_intent_id to orders table
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS stripe_payment_intent_id TEXT;

-- Add stripe_subscription_id to subscriptions table if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'subscriptions' AND column_name = 'stripe_subscription_id') THEN
    ALTER TABLE public.subscriptions ADD COLUMN stripe_subscription_id TEXT;
  END IF;
END $$;

-- Update updated_at trigger for gym_stripe_accounts
CREATE TRIGGER update_gym_stripe_accounts_updated_at
  BEFORE UPDATE ON public.gym_stripe_accounts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();