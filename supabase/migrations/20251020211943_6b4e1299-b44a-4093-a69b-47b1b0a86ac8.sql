-- Create portal_branding table
CREATE TABLE IF NOT EXISTS public.portal_branding (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL UNIQUE REFERENCES public.gyms(id) ON DELETE CASCADE,
  primary_color TEXT NOT NULL DEFAULT '#1E40AF',
  secondary_color TEXT NOT NULL DEFAULT '#DC2626',
  mobile_color TEXT NOT NULL DEFAULT '#1E40AF',
  logo_url TEXT,
  background_image_url TEXT,
  background_transparency BOOLEAN DEFAULT true,
  splash_image_url TEXT,
  splash_title TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Create storage buckets for branding assets
INSERT INTO storage.buckets (id, name, public) 
VALUES 
  ('portal-logos', 'portal-logos', true),
  ('portal-backgrounds', 'portal-backgrounds', true),
  ('portal-splash-images', 'portal-splash-images', true)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS on portal_branding
ALTER TABLE public.portal_branding ENABLE ROW LEVEL SECURITY;

-- RLS policies for portal_branding
CREATE POLICY "Gym admins can view their portal branding"
  ON public.portal_branding FOR SELECT
  USING (gym_id = get_current_user_gym_id());

CREATE POLICY "Gym admins can update their portal branding"
  ON public.portal_branding FOR UPDATE
  USING (gym_id = get_current_user_gym_id());

CREATE POLICY "Gym admins can insert their portal branding"
  ON public.portal_branding FOR INSERT
  WITH CHECK (gym_id = get_current_user_gym_id());

CREATE POLICY "Anyone can view portal branding by gym"
  ON public.portal_branding FOR SELECT
  USING (true);

-- Storage policies for portal-logos
CREATE POLICY "Gym admins can upload their logos"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'portal-logos' AND
    auth.uid() IN (SELECT id FROM users WHERE gym_id::text = (storage.foldername(name))[1] AND role = 'admin')
  );

CREATE POLICY "Gym admins can update their logos"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'portal-logos' AND
    auth.uid() IN (SELECT id FROM users WHERE gym_id::text = (storage.foldername(name))[1] AND role = 'admin')
  );

CREATE POLICY "Gym admins can delete their logos"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'portal-logos' AND
    auth.uid() IN (SELECT id FROM users WHERE gym_id::text = (storage.foldername(name))[1] AND role = 'admin')
  );

CREATE POLICY "Anyone can view portal logos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'portal-logos');

-- Storage policies for portal-backgrounds
CREATE POLICY "Gym admins can upload their backgrounds"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'portal-backgrounds' AND
    auth.uid() IN (SELECT id FROM users WHERE gym_id::text = (storage.foldername(name))[1] AND role = 'admin')
  );

CREATE POLICY "Gym admins can update their backgrounds"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'portal-backgrounds' AND
    auth.uid() IN (SELECT id FROM users WHERE gym_id::text = (storage.foldername(name))[1] AND role = 'admin')
  );

CREATE POLICY "Gym admins can delete their backgrounds"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'portal-backgrounds' AND
    auth.uid() IN (SELECT id FROM users WHERE gym_id::text = (storage.foldername(name))[1] AND role = 'admin')
  );

CREATE POLICY "Anyone can view portal backgrounds"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'portal-backgrounds');

-- Storage policies for portal-splash-images
CREATE POLICY "Gym admins can upload their splash images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'portal-splash-images' AND
    auth.uid() IN (SELECT id FROM users WHERE gym_id::text = (storage.foldername(name))[1] AND role = 'admin')
  );

CREATE POLICY "Gym admins can update their splash images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'portal-splash-images' AND
    auth.uid() IN (SELECT id FROM users WHERE gym_id::text = (storage.foldername(name))[1] AND role = 'admin')
  );

CREATE POLICY "Gym admins can delete their splash images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'portal-splash-images' AND
    auth.uid() IN (SELECT id FROM users WHERE gym_id::text = (storage.foldername(name))[1] AND role = 'admin')
  );

CREATE POLICY "Anyone can view portal splash images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'portal-splash-images');

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_portal_branding_gym_id ON public.portal_branding(gym_id);

-- Insert default branding for existing gyms
INSERT INTO public.portal_branding (gym_id, primary_color, secondary_color, mobile_color)
SELECT id, '#1E40AF', '#DC2626', '#1E40AF' 
FROM public.gyms
ON CONFLICT (gym_id) DO NOTHING;

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_portal_branding_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER portal_branding_updated_at
  BEFORE UPDATE ON public.portal_branding
  FOR EACH ROW
  EXECUTE FUNCTION update_portal_branding_updated_at();