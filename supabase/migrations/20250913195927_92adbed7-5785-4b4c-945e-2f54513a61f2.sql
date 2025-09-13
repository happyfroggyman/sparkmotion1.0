-- Set all gym_id foreign keys to ON DELETE CASCADE where missing
-- This enables deleting a gym along with all its dependent rows safely

-- 1) announcements.gym_id
ALTER TABLE public.announcements
  DROP CONSTRAINT IF EXISTS announcements_gym_id_fkey;
ALTER TABLE public.announcements
  ADD CONSTRAINT announcements_gym_id_fkey
  FOREIGN KEY (gym_id) REFERENCES public.gyms(id) ON DELETE CASCADE;

-- 2) camps.gym_id
ALTER TABLE public.camps
  DROP CONSTRAINT IF EXISTS camps_gym_id_fkey;
ALTER TABLE public.camps
  ADD CONSTRAINT camps_gym_id_fkey
  FOREIGN KEY (gym_id) REFERENCES public.gyms(id) ON DELETE CASCADE;

-- 3) class_types.gym_id
ALTER TABLE public.class_types
  DROP CONSTRAINT IF EXISTS class_types_gym_id_fkey;
ALTER TABLE public.class_types
  ADD CONSTRAINT class_types_gym_id_fkey
  FOREIGN KEY (gym_id) REFERENCES public.gyms(id) ON DELETE CASCADE;

-- 4) events.gym_id
ALTER TABLE public.events
  DROP CONSTRAINT IF EXISTS events_gym_id_fkey;
ALTER TABLE public.events
  ADD CONSTRAINT events_gym_id_fkey
  FOREIGN KEY (gym_id) REFERENCES public.gyms(id) ON DELETE CASCADE;

-- 5) orders.gym_id
ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_gym_id_fkey;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_gym_id_fkey
  FOREIGN KEY (gym_id) REFERENCES public.gyms(id) ON DELETE CASCADE;

-- 6) registrations.gym_id
-- Note: table exists in your DB and references gyms; set to CASCADE
ALTER TABLE public.registrations
  DROP CONSTRAINT IF EXISTS registrations_gym_id_fkey;
ALTER TABLE public.registrations
  ADD CONSTRAINT registrations_gym_id_fkey
  FOREIGN KEY (gym_id) REFERENCES public.gyms(id) ON DELETE CASCADE;

-- 7) staff_schedules.gym_id
ALTER TABLE public.staff_schedules
  DROP CONSTRAINT IF EXISTS staff_schedules_gym_id_fkey;
ALTER TABLE public.staff_schedules
  ADD CONSTRAINT staff_schedules_gym_id_fkey
  FOREIGN KEY (gym_id) REFERENCES public.gyms(id) ON DELETE CASCADE;

-- 8) students.gym_id
ALTER TABLE public.students
  DROP CONSTRAINT IF EXISTS students_gym_id_fkey;
ALTER TABLE public.students
  ADD CONSTRAINT students_gym_id_fkey
  FOREIGN KEY (gym_id) REFERENCES public.gyms(id) ON DELETE CASCADE;