-- Allow anonymous users to view classes (for public parent portal)
CREATE POLICY "Anonymous users can view classes"
ON public.classes
FOR SELECT
TO anon
USING (true);

-- Allow anonymous users to view events (for public parent portal)
CREATE POLICY "Anonymous users can view events"
ON public.events
FOR SELECT
TO anon
USING (true);

-- Allow anonymous users to view event instances (for public parent portal)
CREATE POLICY "Anonymous users can view event_instances"
ON public.event_instances
FOR SELECT
TO anon
USING (true);