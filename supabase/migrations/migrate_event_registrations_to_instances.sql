
-- Function to migrate event registrations to use event instances
CREATE OR REPLACE FUNCTION public.migrate_event_registrations_to_instances()
RETURNS integer AS $$
DECLARE
  updated_count INTEGER := 0;
  r RECORD;
BEGIN
  -- Loop through each registration without an event_instance_id but with an event_id
  FOR r IN 
    SELECT er.id, er.event_id, e.is_recurring
    FROM public.event_registrations er
    JOIN public.events e ON e.id = er.event_id
    WHERE er.event_instance_id IS NULL AND er.event_id IS NOT NULL
  LOOP
    -- For non-recurring events, find the single instance
    IF NOT r.is_recurring THEN
      UPDATE public.event_registrations
      SET event_instance_id = (
        SELECT id FROM public.event_instances 
        WHERE event_id = r.event_id 
        LIMIT 1
      )
      WHERE id = r.id;
      
      IF FOUND THEN
        updated_count := updated_count + 1;
      END IF;
    ELSE
      -- For recurring events, this is more complex
      -- We would need to associate with the next upcoming instance
      -- For now, we'll just leave them associated with the parent event
      -- and handle this in the application code
      NULL;
    END IF;
  END LOOP;
  
  RETURN updated_count;
END;
$$ LANGUAGE plpgsql;

-- Run the migration
SELECT public.migrate_event_registrations_to_instances();
