-- Update skill_ratings table constraint to enforce 1-3 star rating system
ALTER TABLE skill_ratings
DROP CONSTRAINT IF EXISTS skill_ratings_rating_check;

ALTER TABLE skill_ratings
ADD CONSTRAINT skill_ratings_rating_check CHECK (rating BETWEEN 1 AND 3);