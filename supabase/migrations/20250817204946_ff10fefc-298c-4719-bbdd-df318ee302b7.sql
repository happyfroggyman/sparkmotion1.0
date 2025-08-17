-- Create skill_ratings table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.skill_ratings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    student_id UUID NOT NULL,
    skill_id UUID NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 3),
    gym_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    UNIQUE(student_id, skill_id)
);

-- Add gym_id column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'skill_ratings' 
        AND column_name = 'gym_id'
    ) THEN
        ALTER TABLE skill_ratings ADD COLUMN gym_id UUID;
    END IF;
END $$;

-- Create skills table if it doesn't exist  
CREATE TABLE IF NOT EXISTS public.skills (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    level TEXT NOT NULL CHECK (level IN ('beginner', 'intermediate', 'advanced')),
    description TEXT,
    gym_id UUID NOT NULL,
    has_video BOOLEAN DEFAULT false,
    has_image BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS on skill_ratings table
ALTER TABLE public.skill_ratings ENABLE ROW LEVEL SECURITY;

-- Enable RLS on skills table
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for skill_ratings
DROP POLICY IF EXISTS "Staff can manage skill ratings for their gym" ON skill_ratings;
CREATE POLICY "Staff can manage skill ratings for their gym" ON skill_ratings
    FOR ALL
    TO authenticated
    USING (gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()))
    WITH CHECK (gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()));

-- Create RLS policies for skills
DROP POLICY IF EXISTS "Staff can view skills for their gym" ON skills;
CREATE POLICY "Staff can view skills for their gym" ON skills
    FOR SELECT
    TO authenticated
    USING (gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()));

DROP POLICY IF EXISTS "Staff can manage skills for their gym" ON skills;
CREATE POLICY "Staff can manage skills for their gym" ON skills
    FOR ALL
    TO authenticated
    USING (gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()))
    WITH CHECK (gym_id IN (SELECT gym_id FROM users WHERE id = auth.uid()));

-- Create trigger for updating updated_at
CREATE OR REPLACE FUNCTION update_skill_ratings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_skill_ratings_updated_at_trigger ON skill_ratings;
CREATE TRIGGER update_skill_ratings_updated_at_trigger
    BEFORE UPDATE ON skill_ratings
    FOR EACH ROW
    EXECUTE FUNCTION update_skill_ratings_updated_at();