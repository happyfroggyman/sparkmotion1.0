
-- This function should be run in the Supabase SQL Editor to create a database function
-- that can delete event registrations while bypassing any RLS issues

CREATE OR REPLACE FUNCTION public.delete_event_registration(registration_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER -- This runs with the privileges of the function creator
AS $$
BEGIN
  DELETE FROM public.event_registrations WHERE id = registration_id;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.delete_event_registration TO authenticated;
