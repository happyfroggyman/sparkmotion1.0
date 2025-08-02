-- Update skill_ratings table to restrict ratings to 1-3 instead of 1-5
ALTER TABLE skill_ratings
DROP CONSTRAINT IF EXISTS skill_ratings_rating_check;

ALTER TABLE skill_ratings
ADD CONSTRAINT skill_ratings_rating_check CHECK (rating >= 1 AND rating <= 3);