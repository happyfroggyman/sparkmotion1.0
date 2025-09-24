-- Add discount fields to enrollments table
ALTER TABLE public.enrollments 
ADD COLUMN discount_amount numeric DEFAULT 0,
ADD COLUMN discount_type text DEFAULT NULL,
ADD COLUMN discount_reason text DEFAULT NULL;

-- Add discount fields to event_registrations table
ALTER TABLE public.event_registrations
ADD COLUMN discount_amount numeric DEFAULT 0,
ADD COLUMN discount_type text DEFAULT NULL,
ADD COLUMN discount_reason text DEFAULT NULL;

-- Add check constraints for discount validation
ALTER TABLE public.enrollments 
ADD CONSTRAINT enrollments_discount_amount_check CHECK (discount_amount >= 0),
ADD CONSTRAINT enrollments_discount_type_check CHECK (discount_type IS NULL OR discount_type IN ('percentage', 'fixed'));

ALTER TABLE public.event_registrations
ADD CONSTRAINT event_registrations_discount_amount_check CHECK (discount_amount >= 0),
ADD CONSTRAINT event_registrations_discount_type_check CHECK (discount_type IS NULL OR discount_type IN ('percentage', 'fixed'));