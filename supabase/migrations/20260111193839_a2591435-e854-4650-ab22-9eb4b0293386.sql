-- Function to convert day name to number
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
$$ LANGUAGE plpgsql;

-- Function to sync staff schedule from class
CREATE OR REPLACE FUNCTION public.sync_staff_schedule_from_class()
RETURNS TRIGGER AS $$
DECLARE
  day_num smallint;
BEGIN
  -- Handle instructor removal (UPDATE where instructor changed from someone to NULL)
  IF TG_OP = 'UPDATE' AND OLD.instructor IS NOT NULL AND NEW.instructor IS NULL THEN
    DELETE FROM public.staff_schedules WHERE class_id = NEW.id;
    RETURN NEW;
  END IF;

  -- Handle instructor change (UPDATE where instructor changed to a different person)
  IF TG_OP = 'UPDATE' AND OLD.instructor IS NOT NULL AND NEW.instructor IS NOT NULL AND OLD.instructor != NEW.instructor THEN
    DELETE FROM public.staff_schedules WHERE class_id = NEW.id;
  END IF;

  -- Only proceed if there's an instructor assigned
  IF NEW.instructor IS NULL THEN
    RETURN NEW;
  END IF;

  -- Calculate day of week number
  day_num := public.day_name_to_number(NEW.day_of_week)::smallint;
  
  -- If no valid day_of_week, use the date's day
  IF day_num IS NULL AND NEW.date IS NOT NULL THEN
    day_num := EXTRACT(DOW FROM NEW.date)::smallint;
  END IF;
  
  -- Default to 1 (Monday) if still null
  IF day_num IS NULL THEN
    day_num := 1::smallint;
  END IF;

  -- Check if a schedule entry already exists for this class
  IF EXISTS (SELECT 1 FROM public.staff_schedules WHERE class_id = NEW.id) THEN
    -- Update existing schedule
    UPDATE public.staff_schedules
    SET 
      staff_id = NEW.instructor,
      start_time = NEW.start_time,
      end_time = NEW.end_time,
      day_of_week = day_num,
      date = NEW.date,
      start_date = NEW.date
    WHERE class_id = NEW.id;
  ELSE
    -- Insert new schedule entry
    INSERT INTO public.staff_schedules (
      staff_id,
      class_id,
      gym_id,
      date,
      start_date,
      day_of_week,
      start_time,
      end_time
    ) VALUES (
      NEW.instructor,
      NEW.id,
      NEW.gym_id,
      NEW.date,
      NEW.date,
      day_num,
      NEW.start_time,
      NEW.end_time
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger on classes table
DROP TRIGGER IF EXISTS on_class_instructor_change ON public.classes;
CREATE TRIGGER on_class_instructor_change
  AFTER INSERT OR UPDATE OF instructor, start_time, end_time, day_of_week, date
  ON public.classes
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_staff_schedule_from_class();

-- Function to remove staff schedule when class is deleted
CREATE OR REPLACE FUNCTION public.remove_staff_schedule_on_class_delete()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM public.staff_schedules WHERE class_id = OLD.id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for class deletion
DROP TRIGGER IF EXISTS on_class_delete ON public.classes;
CREATE TRIGGER on_class_delete
  AFTER DELETE ON public.classes
  FOR EACH ROW
  EXECUTE FUNCTION public.remove_staff_schedule_on_class_delete();

-- Backfill existing classes that have instructors but no staff_schedules
INSERT INTO public.staff_schedules (staff_id, class_id, gym_id, date, start_date, day_of_week, start_time, end_time)
SELECT 
  c.instructor,
  c.id,
  c.gym_id,
  c.date,
  c.date,
  COALESCE(public.day_name_to_number(c.day_of_week)::smallint, EXTRACT(DOW FROM c.date)::smallint, 1::smallint),
  c.start_time,
  c.end_time
FROM public.classes c
WHERE c.instructor IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.staff_schedules ss WHERE ss.class_id = c.id
  );