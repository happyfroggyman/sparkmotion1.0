
-- First create the database function to clean up expired instances
CREATE OR REPLACE FUNCTION public.cleanup_expired_event_instances()
RETURNS integer
LANGUAGE plpgsql
AS $$
DECLARE
  deleted_count INTEGER := 0;
  cutoff_date DATE := CURRENT_DATE - INTERVAL '30 days'; -- Consider instances before this date as expired
BEGIN
  -- Delete instances that are more than 30 days old (only if they don't have registrations)
  WITH deleted AS (
    DELETE FROM public.event_instances ei
    WHERE ei.date < cutoff_date
    AND NOT EXISTS (
      SELECT 1
      FROM public.event_registrations er
      WHERE er.event_instance_id = ei.id
    )
    RETURNING *
  )
  SELECT COUNT(*) INTO deleted_count FROM deleted;
  
  RETURN deleted_count;
END;
$$;

-- Set up a cron job to run the generate_event_instances function daily
SELECT cron.schedule(
  'generate-event-instances-daily',
  '0 0 * * *', -- Run at midnight every day
  $$
  SELECT generate_event_instances(CURRENT_DATE, CURRENT_DATE + INTERVAL '6 months');
  SELECT cleanup_expired_event_instances();
  $$
);
