-- Create calendar_settings table for storing color customizations
CREATE TABLE public.calendar_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type_id UUID, -- class_type_id for classes, null for events
  color TEXT NOT NULL, -- hex color code
  gym_id UUID NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.calendar_settings ENABLE ROW LEVEL SECURITY;

-- Create policies for calendar settings
CREATE POLICY "Users can manage calendar settings for their gym" 
ON public.calendar_settings 
FOR ALL
USING (gym_id = get_user_gym_id())
WITH CHECK (gym_id = get_user_gym_id());

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_calendar_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_calendar_settings_updated_at
BEFORE UPDATE ON public.calendar_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_calendar_settings_updated_at();