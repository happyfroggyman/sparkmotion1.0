-- Add subscription period tracking columns to enrollments table
ALTER TABLE public.enrollments 
ADD COLUMN IF NOT EXISTS current_period_start timestamp with time zone,
ADD COLUMN IF NOT EXISTS current_period_end timestamp with time zone,
ADD COLUMN IF NOT EXISTS cancel_at_period_end boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS will_renew boolean DEFAULT true;

-- Add comment for documentation
COMMENT ON COLUMN public.enrollments.current_period_start IS 'Start of the current billing period from Stripe';
COMMENT ON COLUMN public.enrollments.current_period_end IS 'End of the current billing period from Stripe - when subscription renews or ends';
COMMENT ON COLUMN public.enrollments.cancel_at_period_end IS 'Whether the subscription will be cancelled at the end of the current period';
COMMENT ON COLUMN public.enrollments.will_renew IS 'Whether the subscription will automatically renew';