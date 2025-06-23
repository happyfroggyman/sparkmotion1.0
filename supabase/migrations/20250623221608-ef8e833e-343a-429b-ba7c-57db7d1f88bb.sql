
-- Add start_date column to staff_schedules table
ALTER TABLE staff_schedules
ADD COLUMN start_date DATE NOT NULL DEFAULT CURRENT_DATE;
