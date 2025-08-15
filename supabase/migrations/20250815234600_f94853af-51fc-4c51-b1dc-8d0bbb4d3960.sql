-- Add missing foreign key constraint between classes.instructor and users.id
ALTER TABLE classes 
ADD CONSTRAINT fk_classes_instructor 
FOREIGN KEY (instructor) REFERENCES users(id) ON DELETE SET NULL;