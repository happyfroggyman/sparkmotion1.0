-- Create gym_quickbooks_accounts table
CREATE TABLE public.gym_quickbooks_accounts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  gym_id UUID NOT NULL UNIQUE,
  quickbooks_account_id TEXT,
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  payouts_enabled BOOLEAN DEFAULT false,
  account_status TEXT DEFAULT 'pending'::text,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.gym_quickbooks_accounts ENABLE ROW LEVEL SECURITY;

-- Create policies for QuickBooks accounts
CREATE POLICY "Gym admins can manage their quickbooks accounts" 
ON public.gym_quickbooks_accounts 
FOR ALL 
TO authenticated
USING (gym_id IN ( SELECT users.gym_id
   FROM users
  WHERE (users.id = auth.uid())))
WITH CHECK (gym_id IN ( SELECT users.gym_id
   FROM users
  WHERE (users.id = auth.uid())));

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_gym_quickbooks_accounts_updated_at
BEFORE UPDATE ON public.gym_quickbooks_accounts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();