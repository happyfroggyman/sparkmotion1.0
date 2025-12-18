-- Add payment_plans column to classes table
ALTER TABLE public.classes 
ADD COLUMN IF NOT EXISTS payment_plans jsonb DEFAULT '[]'::jsonb;

-- Add payment columns to enrollments table
ALTER TABLE public.enrollments 
ADD COLUMN IF NOT EXISTS payment_plan text,
ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS stripe_subscription_id text;

-- Add index for faster queries on payment status
CREATE INDEX IF NOT EXISTS idx_enrollments_payment_status ON public.enrollments(payment_status);

-- Add index for stripe subscription lookups
CREATE INDEX IF NOT EXISTS idx_enrollments_stripe_subscription ON public.enrollments(stripe_subscription_id) WHERE stripe_subscription_id IS NOT NULL;

-- Comment explaining the payment_plans schema
COMMENT ON COLUMN public.classes.payment_plans IS 'JSON array of payment plan options: [{id, frequency, price, discount_percentage?, discount_fixed?, is_default?, stripe_price_id?}]';