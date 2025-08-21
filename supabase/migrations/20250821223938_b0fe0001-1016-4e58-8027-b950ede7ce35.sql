-- Secure public data tables by restricting RLS policies to authenticated gym users

-- 1. gym_settings: Remove public access, restrict to authenticated gym users
DROP POLICY IF EXISTS "Allow full access to gym_settings" ON public.gym_settings;

CREATE POLICY "Authenticated gym users can view gym_settings"
ON public.gym_settings
FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT gym_id 
    FROM users 
    WHERE id = auth.uid()
  )
);

CREATE POLICY "Gym admins can manage gym_settings"
ON public.gym_settings
FOR ALL
TO authenticated
USING (
  id IN (
    SELECT gym_id 
    FROM users 
    WHERE id = auth.uid() AND role IN ('admin')
  )
)
WITH CHECK (
  id IN (
    SELECT gym_id 
    FROM users 
    WHERE id = auth.uid() AND role IN ('admin')
  )
);

-- 2. class_sessions: Remove public access, restrict to authenticated gym users
DROP POLICY IF EXISTS "Allow full access to class_sessions" ON public.class_sessions;

CREATE POLICY "Authenticated gym users can view class_sessions"
ON public.class_sessions
FOR SELECT
TO authenticated
USING (
  class_id IN (
    SELECT c.id 
    FROM classes c
    JOIN users u ON u.gym_id = c.gym_id
    WHERE u.id = auth.uid()
  )
);

CREATE POLICY "Gym staff can manage class_sessions"
ON public.class_sessions
FOR ALL
TO authenticated
USING (
  class_id IN (
    SELECT c.id 
    FROM classes c
    JOIN users u ON u.gym_id = c.gym_id
    WHERE u.id = auth.uid() AND u.role IN ('admin', 'staff')
  )
)
WITH CHECK (
  class_id IN (
    SELECT c.id 
    FROM classes c
    JOIN users u ON u.gym_id = c.gym_id
    WHERE u.id = auth.uid() AND u.role IN ('admin', 'staff')
  )
);

-- 3. event_instances: Remove public access, restrict to authenticated gym users
DROP POLICY IF EXISTS "Anyone can view event instances" ON public.event_instances;

CREATE POLICY "Authenticated gym users can view event_instances"
ON public.event_instances
FOR SELECT
TO authenticated
USING (
  event_id IN (
    SELECT e.id
    FROM events e
    JOIN users u ON u.gym_id = e.gym_id
    WHERE u.id = auth.uid()
  )
);

-- Keep existing admin policies for event_instances management

-- 4. event_registrations: Remove overly permissive policies
DROP POLICY IF EXISTS "Users can insert event registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can update event registrations" ON public.event_registrations;
DROP POLICY IF EXISTS "Users can view event registrations" ON public.event_registrations;

CREATE POLICY "Authenticated gym users can view event_registrations"
ON public.event_registrations
FOR SELECT
TO authenticated
USING (
  event_instance_id IN (
    SELECT ei.id
    FROM event_instances ei
    JOIN events e ON e.id = ei.event_id
    JOIN users u ON u.gym_id = e.gym_id
    WHERE u.id = auth.uid()
  )
);

-- 5. inventory_categories: Remove public access, restrict to authenticated gym users
DROP POLICY IF EXISTS "Authenticated users can modify categories" ON public.inventory_categories;
DROP POLICY IF EXISTS "Authenticated users can view categories" ON public.inventory_categories;

CREATE POLICY "Authenticated gym users can view inventory_categories"
ON public.inventory_categories
FOR SELECT
TO authenticated
USING (
  -- Categories are shared, but restrict to users who have gym access
  auth.uid() IN (SELECT id FROM users WHERE gym_id IS NOT NULL)
);

CREATE POLICY "Gym admins can manage inventory_categories"
ON public.inventory_categories
FOR ALL
TO authenticated
USING (
  get_current_user_role() IN ('admin')
)
WITH CHECK (
  get_current_user_role() IN ('admin')
);

-- 6. Strengthen inventory_items policy (it was already somewhat restricted but can be improved)
-- The existing policy allows access when gym_id IS NULL - this should be removed for security

CREATE POLICY "Gym staff can manage inventory_items for their gym"
ON public.inventory_items
FOR ALL
TO authenticated
USING (
  gym_id IN (
    SELECT gym_id 
    FROM users 
    WHERE id = auth.uid() AND role IN ('admin', 'staff')
  )
)
WITH CHECK (
  gym_id IN (
    SELECT gym_id 
    FROM users 
    WHERE id = auth.uid() AND role IN ('admin', 'staff')
  )
);