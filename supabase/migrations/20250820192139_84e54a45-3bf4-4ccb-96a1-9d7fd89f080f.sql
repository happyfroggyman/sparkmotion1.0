-- Drop both existing constraints to clean up
ALTER TABLE gyms 
DROP CONSTRAINT IF EXISTS gyms_preferred_processor_check;

ALTER TABLE gyms
DROP CONSTRAINT IF EXISTS preferred_processor_check;

-- Add single constraint that includes all three processors
ALTER TABLE gyms
ADD CONSTRAINT gyms_preferred_processor_check CHECK (preferred_processor IN ('stripe', 'paypal', 'quickbooks'));