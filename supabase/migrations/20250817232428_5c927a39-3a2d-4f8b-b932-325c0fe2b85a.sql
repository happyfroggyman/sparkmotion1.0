-- Create staff_reviews table
CREATE TABLE public.staff_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text TEXT,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  gym_id UUID REFERENCES public.gyms(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.staff_reviews ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Admins can view staff reviews for their gym" ON public.staff_reviews
  FOR SELECT
  TO authenticated
  USING (
    gym_id = get_current_user_gym_id() 
    AND get_current_user_role() = 'admin'
  );

CREATE POLICY "Admins can manage staff reviews for their gym" ON public.staff_reviews
  FOR ALL
  TO authenticated
  USING (
    gym_id = get_current_user_gym_id() 
    AND get_current_user_role() = 'admin'
  )
  WITH CHECK (
    gym_id = get_current_user_gym_id() 
    AND get_current_user_role() = 'admin'
  );

-- Create index for better performance
CREATE INDEX idx_staff_reviews_staff_id ON public.staff_reviews(staff_id);
CREATE INDEX idx_staff_reviews_gym_id ON public.staff_reviews(gym_id);