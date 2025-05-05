
-- This script migrates existing event registrations to use event_instances
-- It should be run after event_instances are created

-- 1. Create instances for non-recurring events if they don't exist yet
INSERT INTO public.event_instances (event_id, date, start_time, end_time)
SELECT e.id, e.date, e.start_time, e.end_time
FROM public.events e
WHERE e.is_recurring = false 
  AND e.date IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.event_instances ei 
    WHERE ei.event_id = e.id
  );

-- 2. Update existing registrations to link to their event instances
-- For non-recurring events
UPDATE public.event_registrations er
SET event_instance_id = ei.id
FROM public.event_instances ei
JOIN public.events e ON e.id = ei.event_id
WHERE er.event_id = e.id
  AND e.is_recurring = false
  AND er.event_instance_id IS NULL;

-- For recurring events, this is more complex
-- We would need to know the specific date of each registration
-- For now, we'll keep the event_id field populated
-- and handle those registrations in the application code
