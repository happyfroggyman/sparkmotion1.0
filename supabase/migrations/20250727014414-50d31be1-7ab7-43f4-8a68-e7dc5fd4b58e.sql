-- Add foreign key constraint between enrollments and classes
ALTER TABLE public.enrollments 
ADD CONSTRAINT fk_enrollments_class_id 
FOREIGN KEY (class_id) 
REFERENCES public.classes(id) 
ON DELETE CASCADE;