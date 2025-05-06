
-- Function to migrate event registrations to use event instances
CREATE OR REPLACE FUNCTION public.migrate_event_registrations_to_instances()
RETURNS integer AS $$
DECLARE
  r RECORD;
  updated_count INTEGER := 0;
  instance_id UUID;
BEGIN
  -- Check if event_instance_id column exists in event_registrations table
  -- If it doesn't exist, add it
  BEGIN
    ALTER TABLE public.event_registrations
    ADD COLUMN event_instance_id UUID REFERENCES event_instances(id);
  EXCEPTION
    WHEN duplicate_column THEN
      -- Column already exists, do nothing
      NULL;
  END;

  -- Loop through each registration without an event_instance_id but with an event_id
  FOR r IN 
    SELECT er.id, er.event_id, e.is_recurring
    FROM public.event_registrations er
    JOIN public.events e ON e.id = er.event_id
    WHERE er.event_instance_id IS NULL AND er.event_id IS NOT NULL
  LOOP
    -- For non-recurring events, find the single instance
    IF NOT r.is_recurring THEN
      SELECT id INTO instance_id
      FROM public.event_instances 
      WHERE event_id = r.event_id 
      LIMIT 1;
      
      IF instance_id IS NOT NULL THEN
        UPDATE public.event_registrations
        SET event_instance_id = instance_id
        WHERE id = r.id;
        
        IF FOUND THEN
          updated_count := updated_count + 1;
        END IF;
      END IF;
    ELSE
      -- For recurring events, find the next upcoming instance
      SELECT id INTO instance_id
      FROM public.event_instances 
      WHERE event_id = r.event_id 
      AND date >= CURRENT_DATE
      ORDER BY date ASC
      LIMIT 1;
      
      IF instance_id IS NOT NULL THEN
        UPDATE public.event_registrations
        SET event_instance_id = instance_id
        WHERE id = r.id;
        
        IF FOUND THEN
          updated_count := updated_count + 1;
        END IF;
      END IF;
    END IF;
  END LOOP;
  
  RETURN updated_count;
END;
$$ LANGUAGE plpgsql;

-- Create a function to clean up expired event instances older than 30 days
CREATE OR REPLACE FUNCTION public.cleanup_expired_event_instances()
RETURNS integer AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Delete old instances that are more than 30 days in the past
  DELETE FROM public.event_instances
  WHERE date < (CURRENT_DATE - INTERVAL '30 days')
  RETURNING count(*) INTO deleted_count;
  
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.migrate_event_registrations_to_instances() TO authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_expired_event_instances() TO authenticated;
