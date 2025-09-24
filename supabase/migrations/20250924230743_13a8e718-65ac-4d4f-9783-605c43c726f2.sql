-- Create gym credits system tables
CREATE TABLE public.gym_credits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  gym_id UUID NOT NULL,
  amount NUMERIC NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('earned', 'redeemed')),
  source TEXT NOT NULL CHECK (source IN ('refund', 'advance_payment', 'admin_adjustment')),
  description TEXT,
  order_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE public.gym_credits_balance (
  user_id UUID NOT NULL PRIMARY KEY,
  gym_id UUID NOT NULL,
  balance NUMERIC NOT NULL DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.gym_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gym_credits_balance ENABLE ROW LEVEL SECURITY;

-- RLS Policies for gym_credits
CREATE POLICY "Users can view their own gym credits"
ON public.gym_credits
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view gym credits for their gym"
ON public.gym_credits
FOR SELECT
USING (gym_id IN (
  SELECT users.gym_id
  FROM users
  WHERE users.id = auth.uid()
  AND users.role = 'admin'
));

CREATE POLICY "Service role can manage gym credits"
ON public.gym_credits
FOR ALL
USING (true)
WITH CHECK (true);

-- RLS Policies for gym_credits_balance
CREATE POLICY "Users can view their own credit balance"
ON public.gym_credits_balance
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view credit balances for their gym"
ON public.gym_credits_balance
FOR SELECT
USING (gym_id IN (
  SELECT users.gym_id
  FROM users
  WHERE users.id = auth.uid()
  AND users.role = 'admin'
));

CREATE POLICY "Service role can manage credit balances"
ON public.gym_credits_balance
FOR ALL
USING (true)
WITH CHECK (true);

-- Function to update credit balance
CREATE OR REPLACE FUNCTION public.update_credit_balance()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Insert or update balance
    INSERT INTO public.gym_credits_balance (user_id, gym_id, balance, updated_at)
    VALUES (NEW.user_id, NEW.gym_id, 
      CASE 
        WHEN NEW.type = 'earned' THEN NEW.amount
        WHEN NEW.type = 'redeemed' THEN -NEW.amount
        ELSE 0
      END, 
      now()
    )
    ON CONFLICT (user_id) DO UPDATE SET
      balance = gym_credits_balance.balance + 
        CASE 
          WHEN NEW.type = 'earned' THEN NEW.amount
          WHEN NEW.type = 'redeemed' THEN -NEW.amount
          ELSE 0
        END,
      updated_at = now();
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to automatically update balance
CREATE TRIGGER update_gym_credits_balance
  AFTER INSERT ON public.gym_credits
  FOR EACH ROW
  EXECUTE FUNCTION public.update_credit_balance();

-- Function to get current credit balance
CREATE OR REPLACE FUNCTION public.get_user_credit_balance(user_uuid UUID)
RETURNS NUMERIC AS $$
BEGIN
  RETURN COALESCE(
    (SELECT balance FROM public.gym_credits_balance WHERE user_id = user_uuid),
    0
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;