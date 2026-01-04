-- Add enrollment_token column to pending_enrollments for secure mobile enrollment finalization
ALTER TABLE pending_enrollments 
ADD COLUMN IF NOT EXISTS enrollment_token TEXT;

-- Create index for efficient token lookups
CREATE INDEX IF NOT EXISTS idx_pending_enrollments_token ON pending_enrollments(enrollment_token);