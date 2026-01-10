-- Add billing anchor settings to gyms table for synchronized billing
ALTER TABLE public.gyms 
ADD COLUMN IF NOT EXISTS billing_anchor_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS billing_anchor_day INTEGER CHECK (billing_anchor_day IS NULL OR (billing_anchor_day >= 1 AND billing_anchor_day <= 28));

-- Add comment for documentation
COMMENT ON COLUMN public.gyms.billing_anchor_enabled IS 'When enabled, all class subscriptions are charged on the same day each month';
COMMENT ON COLUMN public.gyms.billing_anchor_day IS 'Day of the month (1-28) when synchronized billing occurs';