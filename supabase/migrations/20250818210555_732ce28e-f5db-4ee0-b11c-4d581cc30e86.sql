-- Create gym_paypal_accounts table
CREATE TABLE IF NOT EXISTS public.gym_paypal_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID REFERENCES public.gyms(id) ON DELETE CASCADE,
  paypal_account_id TEXT,
  onboarding_completed BOOLEAN DEFAULT FALSE,
  account_status TEXT DEFAULT 'pending',
  payouts_enabled BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.gym_paypal_accounts ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for gym_paypal_accounts
CREATE POLICY "Gym admins can manage their paypal accounts" 
ON public.gym_paypal_accounts 
FOR ALL 
USING (gym_id IN (SELECT gym_id FROM public.users WHERE id = auth.uid()));

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION public.update_gym_paypal_accounts_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_gym_paypal_accounts_updated_at
  BEFORE UPDATE ON public.gym_paypal_accounts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_gym_paypal_accounts_updated_at();