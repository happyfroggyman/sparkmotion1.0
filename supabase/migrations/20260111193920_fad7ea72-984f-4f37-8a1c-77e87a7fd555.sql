-- Fix the day_name_to_number function to have search_path set
CREATE OR REPLACE FUNCTION public.day_name_to_number(day_name text)
RETURNS integer AS $$
BEGIN
  RETURN CASE lower(day_name)
    WHEN 'sunday' THEN 0
    WHEN 'monday' THEN 1
    WHEN 'tuesday' THEN 2
    WHEN 'wednesday' THEN 3
    WHEN 'thursday' THEN 4
    WHEN 'friday' THEN 5
    WHEN 'saturday' THEN 6
    ELSE NULL
  END;
END;
$$ LANGUAGE plpgsql SET search_path = public;