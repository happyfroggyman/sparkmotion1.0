-- Add subscription period tracking columns
ALTER TABLE public.subscriptions 
ADD COLUMN IF NOT EXISTS current_period_end timestamp with time zone,
ADD COLUMN IF NOT EXISTS current_period_start timestamp with time zone,
ADD COLUMN IF NOT EXISTS cancel_at_period_end boolean DEFAULT false;

COMMENT ON COLUMN public.subscriptions.current_period_end IS 'End of the current billing period from Stripe';
COMMENT ON COLUMN public.subscriptions.current_period_start IS 'Start of the current billing period from Stripe';
COMMENT ON COLUMN public.subscriptions.cancel_at_period_end IS 'Whether the subscription will be cancelled at the end of the current period';