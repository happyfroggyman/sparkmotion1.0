-- Add missing foreign key constraint between attendance and classes tables
ALTER TABLE attendance 
ADD CONSTRAINT fk_attendance_class_id 
FOREIGN KEY (class_id) REFERENCES classes(id) ON DELETE CASCADE;