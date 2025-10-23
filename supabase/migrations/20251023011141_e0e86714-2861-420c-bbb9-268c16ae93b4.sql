-- Add gender column to classes table
ALTER TABLE classes ADD COLUMN gender text CHECK (gender IN ('boys', 'girls', 'coed'));

-- Set default value for existing classes
UPDATE classes SET gender = 'coed' WHERE gender IS NULL;