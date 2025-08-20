-- Drop existing constraint and add new one to include quickbooks
ALTER TABLE gyms
DROP CONSTRAINT IF EXISTS preferred_processor_check;

ALTER TABLE gyms
ADD CONSTRAINT preferred_processor_check CHECK (preferred_processor IN ('stripe', 'paypal', 'quickbooks'));