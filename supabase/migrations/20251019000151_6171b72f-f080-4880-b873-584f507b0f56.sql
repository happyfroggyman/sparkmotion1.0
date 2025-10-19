-- Update the generate_slug function to remove all separators
CREATE OR REPLACE FUNCTION public.generate_slug(input_text text)
 RETURNS text
 LANGUAGE plpgsql
AS $function$
BEGIN
  RETURN lower(
    regexp_replace(
      regexp_replace(trim(input_text), '[^a-zA-Z0-9]', '', 'g'),
      '\s+', '', 'g'
    )
  );
END;
$function$;