-- First, check existing ratings and update any that are above 3
UPDATE skill_ratings 
SET rating = 3 
WHERE rating > 3;

-- Now add the constraint to restrict ratings to 1-3
ALTER TABLE skill_ratings
DROP CONSTRAINT IF EXISTS skill_ratings_rating_check;

ALTER TABLE skill_ratings
ADD CONSTRAINT skill_ratings_rating_check CHECK (rating >= 1 AND rating <= 3);