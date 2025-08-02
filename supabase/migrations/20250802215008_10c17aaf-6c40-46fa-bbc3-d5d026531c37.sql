-- Add active column to enrollments table
ALTER TABLE enrollments
ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;