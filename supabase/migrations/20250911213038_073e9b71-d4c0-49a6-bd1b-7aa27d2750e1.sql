-- Add RLS policies that use JWT-based gym access for better compatibility

-- New policy for classes table using JWT-based gym access
CREATE POLICY "JWT users can view classes for their gym" 
ON public.classes 
FOR SELECT 
USING (gym_id = get_current_user_gym_id_safe());

-- New policy for event_instances table using JWT-based gym access  
CREATE POLICY "JWT users can view event_instances for their gym"
ON public.event_instances 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.events 
    WHERE events.id = event_instances.event_id 
    AND events.gym_id = get_current_user_gym_id_safe()
  )
);

-- Add database indexes for better performance
CREATE INDEX IF NOT EXISTS idx_classes_gym_id_recurring ON public.classes (gym_id, is_recurring);
CREATE INDEX IF NOT EXISTS idx_classes_gym_id_date ON public.classes (gym_id, date);
CREATE INDEX IF NOT EXISTS idx_events_gym_id_recurring ON public.events (gym_id, is_recurring);
CREATE INDEX IF NOT EXISTS idx_events_gym_id_date ON public.events (gym_id, date);
CREATE INDEX IF NOT EXISTS idx_event_instances_date ON public.event_instances (date);
CREATE INDEX IF NOT EXISTS idx_event_instances_event_id ON public.event_instances (event_id);