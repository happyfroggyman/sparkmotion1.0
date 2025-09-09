-- Ensure dashboard_config table has proper RLS policies for admin users
-- Drop existing policies if they exist and recreate them
DROP POLICY IF EXISTS "Users can manage their dashboard config" ON public.dashboard_config;

-- Create comprehensive policy for dashboard_config
CREATE POLICY "Users can manage their dashboard config" ON public.dashboard_config
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Ensure RLS is enabled on dashboard_config
ALTER TABLE public.dashboard_config ENABLE ROW LEVEL SECURITY;