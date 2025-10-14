-- Create report_builder_settings table
CREATE TABLE public.report_builder_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES public.gyms(id) ON DELETE CASCADE,
  
  -- Default Preferences
  default_report_type TEXT NOT NULL DEFAULT 'custom',
  default_date_range TEXT NOT NULL DEFAULT 'last_30_days',
  default_result_limit INTEGER NOT NULL DEFAULT 1000,
  
  -- Display Settings
  date_format TEXT NOT NULL DEFAULT 'MM/DD/YYYY',
  time_format TEXT NOT NULL DEFAULT '12h',
  currency_format TEXT NOT NULL DEFAULT 'USD',
  number_decimals INTEGER NOT NULL DEFAULT 2,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  UNIQUE(gym_id)
);

-- Enable RLS
ALTER TABLE public.report_builder_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view settings for their gym"
  ON public.report_builder_settings
  FOR SELECT
  USING (gym_id = get_current_user_gym_id());

CREATE POLICY "Admins can insert settings for their gym"
  ON public.report_builder_settings
  FOR INSERT
  WITH CHECK (
    gym_id = get_current_user_gym_id() 
    AND get_current_user_role() = 'admin'
  );

CREATE POLICY "Admins can update settings for their gym"
  ON public.report_builder_settings
  FOR UPDATE
  USING (
    gym_id = get_current_user_gym_id() 
    AND get_current_user_role() = 'admin'
  );

-- Trigger to update updated_at
CREATE TRIGGER update_report_builder_settings_updated_at
  BEFORE UPDATE ON public.report_builder_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to create default settings for a gym
CREATE OR REPLACE FUNCTION public.create_default_report_settings()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.report_builder_settings (gym_id)
  VALUES (NEW.id)
  ON CONFLICT (gym_id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Trigger to create default settings when a new gym is created
CREATE TRIGGER create_gym_report_settings
  AFTER INSERT ON public.gyms
  FOR EACH ROW
  EXECUTE FUNCTION public.create_default_report_settings();