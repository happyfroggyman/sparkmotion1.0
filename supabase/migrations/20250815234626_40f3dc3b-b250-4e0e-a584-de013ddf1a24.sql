-- Convert classes.instructor from text to uuid and add foreign key
-- First, add a new instructor_id column
ALTER TABLE classes ADD COLUMN instructor_id UUID;

-- Copy data from instructor to instructor_id (converting text to uuid)
UPDATE classes SET instructor_id = instructor::uuid WHERE instructor IS NOT NULL;

-- Add foreign key constraint
ALTER TABLE classes 
ADD CONSTRAINT fk_classes_instructor_id 
FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE SET NULL;

-- Drop the old instructor column
ALTER TABLE classes DROP COLUMN instructor;

-- Rename instructor_id to instructor for backward compatibility
ALTER TABLE classes RENAME COLUMN instructor_id TO instructor;