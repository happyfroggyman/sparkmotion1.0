-- Update functions to use recommended empty search_path setting for security
BEGIN;

-- Update all functions to use recommended empty search_path setting
CREATE OR REPLACE FUNCTION public.get_current_gym_id()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$function$;

CREATE OR REPLACE FUNCTION public.get_user_role_safe(user_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT role::text FROM public.users WHERE id = user_id;
$function$;

CREATE OR REPLACE FUNCTION public.get_gym_by_signup_code(code_param text)
 RETURNS TABLE(id uuid, name text, signup_code text, parent_signup_code text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT g.id, g.name, g.signup_code, g.parent_signup_code
  FROM public.gyms g
  WHERE g.signup_code = code_param OR g.parent_signup_code = code_param;
$function$;

CREATE OR REPLACE FUNCTION public.get_gym_by_parent_code(parent_code_param text)
 RETURNS TABLE(id uuid, name text, code text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT g.id, g.name, g.code
  FROM public.gyms g
  WHERE g.parent_signup_code = parent_code_param;
$function$;

CREATE OR REPLACE FUNCTION public.get_current_user_id()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT auth.uid();
$function$;

CREATE OR REPLACE FUNCTION public.get_gym_members(gym_id_param uuid)
 RETURNS TABLE(id uuid, first_name text, last_name text, email text, role user_role, gym_id uuid, hourly_rate numeric, created_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT 
    u.id,
    u.first_name,
    u.last_name,
    u.email,
    u.role,
    u.gym_id,
    u.hourly_rate,
    u.created_at
  FROM public.users u
  WHERE u.gym_id = gym_id_param
  AND EXISTS (
    SELECT 1 FROM public.users requesting_user
    WHERE requesting_user.id = auth.uid()
    AND requesting_user.gym_id = gym_id_param
  );
$function$;

CREATE OR REPLACE FUNCTION public.get_public_gym_list()
 RETURNS TABLE(id uuid, name text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT g.id, g.name
  FROM public.gyms g
  ORDER BY g.name;
$function$;

CREATE OR REPLACE FUNCTION public.get_current_user_role()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT role::text FROM public.users WHERE id = auth.uid();
$function$;

CREATE OR REPLACE FUNCTION public.get_current_user_role_safe()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT COALESCE(
    (auth.jwt() -> 'user_metadata' ->> 'role'),
    (auth.jwt() ->> 'role'),
    'parent'
  );
$function$;

CREATE OR REPLACE FUNCTION public.get_current_user_gym_id_safe()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT COALESCE(
    ((auth.jwt() -> 'user_metadata' ->> 'gym_id')::uuid),
    ((auth.jwt() ->> 'gym_id')::uuid),
    NULL
  );
$function$;

CREATE OR REPLACE FUNCTION public.get_user_role(user_id uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT role FROM public.users WHERE id = user_id;
$function$;

CREATE OR REPLACE FUNCTION public.user_is_admin(user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT (public.get_user_role(user_id) = 'admin')::BOOLEAN;
$function$;

CREATE OR REPLACE FUNCTION public.is_user_admin(user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT (role = 'admin') FROM public.users WHERE id = user_id;
$function$;

CREATE OR REPLACE FUNCTION public.is_user_staff_or_admin(user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT (role IN ('admin', 'staff')) FROM public.users WHERE id = user_id;
$function$;

CREATE OR REPLACE FUNCTION public.get_current_user_gym_id()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$function$;

CREATE OR REPLACE FUNCTION public.get_user_gym_id()
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path = ''
AS $function$
  SELECT gym_id FROM public.users WHERE id = auth.uid();
$function$;

COMMIT;