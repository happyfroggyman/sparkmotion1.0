-- Remove the security definer view as it poses security risks
DROP VIEW IF EXISTS public.gym_members;

-- The get_gym_members function is secure and can be used instead
-- It already checks that the requesting user is in the same gym