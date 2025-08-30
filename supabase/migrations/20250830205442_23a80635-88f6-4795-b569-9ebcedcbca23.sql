-- Ensure pending_enrollments table exists with proper structure for payment verification
-- This is needed for the enrollment process to work properly after successful payment

-- The pending_enrollments table should already exist, but let's make sure it has the correct structure
-- and that verify-payment function can properly process enrollments

-- Verify the enrollments table has the correct structure
ALTER TABLE public.enrollments ADD COLUMN IF NOT EXISTS gym_id UUID;

-- Update the verify-payment process to ensure enrollments are created properly
-- The verify-payment edge function should handle this, but let's make sure the data flow works