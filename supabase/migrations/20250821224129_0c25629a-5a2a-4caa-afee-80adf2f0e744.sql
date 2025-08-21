-- Fix remaining database function security issues by adding proper search_path settings

-- Fix update_updated_at_column trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'public'
AS $function$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$function$;

-- Fix update_orders_updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_orders_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'public'
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;

-- Fix update_calendar_settings_updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_calendar_settings_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'public'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

-- Fix update_skill_ratings_updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_skill_ratings_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'public'
AS $function$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$function$;

-- Fix delete_event_registration function
CREATE OR REPLACE FUNCTION public.delete_event_registration(registration_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
BEGIN
  DELETE FROM public.event_registrations WHERE id = registration_id;
END;
$function$;

-- Fix update_gym_paypal_accounts_updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_gym_paypal_accounts_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'public'
AS $function$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;

-- Fix update_chat_logs_updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_chat_logs_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'public'
AS $function$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$function$;

-- Fix handle_new_user trigger function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = 'public'
AS $function$  
BEGIN
  BEGIN
    INSERT INTO public.users (
      id,
      email,
      role,
      gym_id,
      first_name,
      last_name
    ) VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'role', 'parent')::public.user_role,
      CASE
        WHEN NEW.raw_user_meta_data->>'gym_id' IS NOT NULL THEN
          (NEW.raw_user_meta_data->>'gym_id')::uuid
        ELSE
          NULL
      END,
      COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
      COALESCE(NEW.raw_user_meta_data->>'last_name', '')
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Error in handle_new_user: %', SQLERRM;
  END;
  RETURN NEW;
END;
$function$;