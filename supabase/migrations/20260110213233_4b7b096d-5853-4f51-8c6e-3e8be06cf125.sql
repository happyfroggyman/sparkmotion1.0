-- Add makeup system settings to gyms table
ALTER TABLE gyms 
ADD COLUMN IF NOT EXISTS makeup_system_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS makeup_expiration_days INTEGER DEFAULT 30,
ADD COLUMN IF NOT EXISTS max_makeups_per_month INTEGER DEFAULT 2;

-- Create makeup_classes table
CREATE TABLE IF NOT EXISTS makeup_classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gym_id UUID NOT NULL REFERENCES gyms(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  original_class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
  original_attendance_id UUID REFERENCES attendance(id) ON DELETE SET NULL,
  original_date DATE NOT NULL,
  makeup_class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
  makeup_date DATE,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'scheduled', 'completed', 'expired', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID,
  used_at TIMESTAMPTZ,
  expires_at DATE
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_makeup_classes_student ON makeup_classes(student_id);
CREATE INDEX IF NOT EXISTS idx_makeup_classes_gym ON makeup_classes(gym_id);
CREATE INDEX IF NOT EXISTS idx_makeup_classes_status ON makeup_classes(status);

-- Enable RLS
ALTER TABLE makeup_classes ENABLE ROW LEVEL SECURITY;

-- RLS policies for makeup_classes
CREATE POLICY "Users can view makeup classes for their gym" ON makeup_classes
  FOR SELECT USING (
    gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid())
  );

CREATE POLICY "Users can insert makeup classes for their gym" ON makeup_classes
  FOR INSERT WITH CHECK (
    gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid())
  );

CREATE POLICY "Users can update makeup classes for their gym" ON makeup_classes
  FOR UPDATE USING (
    gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid())
  );

CREATE POLICY "Users can delete makeup classes for their gym" ON makeup_classes
  FOR DELETE USING (
    gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid())
  );