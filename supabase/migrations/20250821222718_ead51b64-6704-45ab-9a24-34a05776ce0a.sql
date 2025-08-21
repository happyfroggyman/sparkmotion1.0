-- Remove the security definer view to fix linter warning
-- We'll rely on the secure functions instead

DROP VIEW IF EXISTS public.gym_signup_info;