-- Fix database function security by adding proper search_path settings
-- This prevents function hijacking attacks

-- Fix get_user_role function
CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT role FROM public.users WHERE id = user_id;
$function$;

-- Fix user_is_admin function
CREATE OR REPLACE FUNCTION public.user_is_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT (public.get_user_role(user_id) = 'admin')::BOOLEAN;
$function$;

-- Fix get_user_role_safe function
CREATE OR REPLACE FUNCTION public.get_user_role_safe(user_id uuid)
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT role::text FROM public.users WHERE id = user_id;
$function$;

-- Fix is_user_admin function
CREATE OR REPLACE FUNCTION public.is_user_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT (role = 'admin') FROM public.users WHERE id = user_id;
$function$;

-- Fix get_current_user_role function
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS text
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT role FROM public.users WHERE id = auth.uid();
$function$;

-- Fix get_current_user_gym_id function
CREATE OR REPLACE FUNCTION public.get_current_user_gym_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$function$;

-- Fix is_user_staff_or_admin function
CREATE OR REPLACE FUNCTION public.is_user_staff_or_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT (role IN ('admin', 'staff')) FROM public.users WHERE id = user_id;
$function$;

-- Fix get_gym_by_signup_code function
CREATE OR REPLACE FUNCTION public.get_gym_by_signup_code(code_param text)
RETURNS TABLE(id uuid, name text, signup_code text, parent_signup_code text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT g.id, g.name, g.signup_code, g.parent_signup_code
  FROM gyms g
  WHERE g.signup_code = code_param OR g.parent_signup_code = code_param;
$function$;

-- Fix get_gym_by_parent_code function
CREATE OR REPLACE FUNCTION public.get_gym_by_parent_code(parent_code_param text)
RETURNS TABLE(id uuid, name text, code text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT g.id, g.name, g.code
  FROM gyms g
  WHERE g.parent_signup_code = parent_code_param;
$function$;

-- Fix get_public_gym_list function
CREATE OR REPLACE FUNCTION public.get_public_gym_list()
RETURNS TABLE(id uuid, name text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT g.id, g.name
  FROM gyms g
  ORDER BY g.name;
$function$;

-- Fix user_id_is_group_member function
CREATE OR REPLACE FUNCTION public.user_id_is_group_member(user_uuid uuid, group_uuid uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
    SELECT EXISTS(
        SELECT 1 
        FROM group_members 
        WHERE user_id = user_uuid AND group_id = group_uuid
    );
$function$;

-- Fix get_user_gym_id function
CREATE OR REPLACE FUNCTION public.get_user_gym_id()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$function$;

-- Fix generate_unique_code function
CREATE OR REPLACE FUNCTION public.generate_unique_code()
RETURNS text
LANGUAGE plpgsql
SET search_path = 'public'
AS $function$  
DECLARE
  new_code TEXT;
  code_exists BOOLEAN;
BEGIN
  LOOP
    -- Generate a 6-character alphanumeric code using MD5 instead
    new_code := SUBSTRING(MD5(RANDOM()::TEXT), 1, 6);
    
    -- Check if the code already exists in signup_code or parent_signup_code
    SELECT EXISTS (
      SELECT 1
      FROM gyms
      WHERE signup_code = new_code OR parent_signup_code = new_code
    ) INTO code_exists;
    
    -- Exit the loop if the code is unique
    EXIT WHEN NOT code_exists;
  END LOOP;
  
  RETURN new_code;
END;
$function$;

-- Fix generate_event_instances function
CREATE OR REPLACE FUNCTION public.generate_event_instances(start_date_param date, end_date_param date)
RETURNS integer
LANGUAGE plpgsql
SET search_path = 'public'
AS $function$
DECLARE
  rec_event RECORD;
  curr_date DATE;
  day_index INTEGER;
  days_of_week TEXT[] := ARRAY['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  instances_created INTEGER := 0;
BEGIN
  -- Loop through all recurring events
  FOR rec_event IN (
    SELECT id, day_of_week, start_time, end_time
    FROM public.events
    WHERE is_recurring = true
    AND day_of_week IS NOT NULL
  ) LOOP
    -- Find the day index for the event's day_of_week (0=Sunday, 1=Monday, etc.)
    SELECT array_position(days_of_week, LOWER(rec_event.day_of_week)) - 1 INTO day_index;
    
    IF day_index IS NULL THEN
      RAISE NOTICE 'Invalid day_of_week for event %: %', rec_event.id, rec_event.day_of_week;
      CONTINUE;
    END IF;
    
    -- Start from the start_date
    curr_date := start_date_param;
    
    -- Generate instances until end_date
    WHILE curr_date <= end_date_param LOOP
      IF EXTRACT(DOW FROM curr_date) = day_index THEN
        -- Check if an instance already exists for this date
        IF NOT EXISTS (
          SELECT 1
          FROM public.event_instances
          WHERE event_id = rec_event.id
          AND date = curr_date
        ) THEN
          -- Insert new instance
          INSERT INTO public.event_instances (event_id, date, start_time, end_time)
          VALUES (rec_event.id, curr_date, rec_event.start_time, rec_event.end_time);
          
          instances_created := instances_created + 1;
        END IF;
      END IF;
      curr_date := curr_date + INTERVAL '1 day';
    END LOOP;
  END LOOP;
  
  RETURN instances_created;
END;
$function$;

-- Fix migrate_event_registrations_to_instances function
CREATE OR REPLACE FUNCTION public.migrate_event_registrations_to_instances()
RETURNS integer
LANGUAGE plpgsql
SET search_path = 'public'
AS $function$
DECLARE
  reg RECORD;
  inst_id UUID;
  migrated_count INTEGER := 0;
BEGIN
  -- Loop through registrations that have event_id but no event_instance_id
  FOR reg IN (
    SELECT id, event_id, student_id, registration_date
    FROM public.event_registrations
    WHERE event_instance_id IS NULL
    AND event_id IS NOT NULL
  ) LOOP
    -- Find the appropriate event instance
    SELECT id INTO inst_id
    FROM public.event_instances
    WHERE event_id = reg.event_id
    LIMIT 1;
    
    IF inst_id IS NOT NULL THEN
      -- Update the registration to point to the instance
      UPDATE public.event_registrations
      SET event_instance_id = inst_id
      WHERE id = reg.id;
      
      migrated_count := migrated_count + 1;
    END IF;
  END LOOP;
  
  RETURN migrated_count;
END;
$function$;