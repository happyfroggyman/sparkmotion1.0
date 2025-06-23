

-- Update the staff_schedules table to replace time column with start_time and end_time
ALTER TABLE staff_schedules 
DROP COLUMN IF EXISTS time,
ADD COLUMN start_time TIME NOT NULL DEFAULT '09:00:00',
ADD COLUMN end_time TIME NOT NULL DEFAULT '10:00:00';

-- Add a check constraint to ensure end_time is after start_time
ALTER TABLE staff_schedules 
ADD CONSTRAINT check_end_time_after_start_time 
CHECK (end_time > start_time);

-- Enable RLS on staff_schedules table
ALTER TABLE staff_schedules ENABLE ROW LEVEL SECURITY;

