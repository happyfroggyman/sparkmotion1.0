-- Create gym_stripe_accounts table for Stripe Connect integration
CREATE TABLE public.gym_stripe_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  stripe_account_id TEXT UNIQUE NOT NULL,
  account_status TEXT DEFAULT 'pending',
  onboarding_completed BOOLEAN DEFAULT false,
  payouts_enabled BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.gym_stripe_accounts ENABLE ROW LEVEL SECURITY;

-- Create policies for gym_stripe_accounts
CREATE POLICY "Gym admins can manage their stripe accounts" 
ON public.gym_stripe_accounts 
FOR ALL 
USING (gym_id IN (
  SELECT gym_id FROM public.users WHERE id = auth.uid() AND role = 'admin'
));

-- Create policy for edge functions to manage stripe accounts
CREATE POLICY "Edge functions can manage stripe accounts" 
ON public.gym_stripe_accounts 
FOR ALL 
USING (true);

-- Add index for performance
CREATE INDEX idx_gym_stripe_accounts_gym_id ON public.gym_stripe_accounts(gym_id);
CREATE INDEX idx_gym_stripe_accounts_stripe_account_id ON public.gym_stripe_accounts(stripe_account_id);

-- Add trigger for updated_at
CREATE TRIGGER update_gym_stripe_accounts_updated_at
  BEFORE UPDATE ON public.gym_stripe_accounts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Update orders table to include stripe_payment_intent_id if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'stripe_payment_intent_id'
  ) THEN
    ALTER TABLE public.orders ADD COLUMN stripe_payment_intent_id TEXT;
  END IF;
END $$;

-- Update subscriptions table to include stripe_subscription_id if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'subscriptions' AND column_name = 'stripe_subscription_id'
  ) THEN
    ALTER TABLE public.subscriptions ADD COLUMN stripe_subscription_id TEXT;
  END IF;
END $$;