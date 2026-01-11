-- Drop the auto-sync triggers and functions
DROP TRIGGER IF EXISTS on_class_instructor_change ON public.classes;
DROP TRIGGER IF EXISTS on_class_delete ON public.classes;
DROP FUNCTION IF EXISTS public.sync_staff_schedule_from_class();
DROP FUNCTION IF EXISTS public.remove_staff_schedule_on_class_delete();

-- Keep day_name_to_number function as it may be useful elsewhere