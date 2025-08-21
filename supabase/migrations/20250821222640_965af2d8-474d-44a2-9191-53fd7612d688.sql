-- Fix the conflicting RLS policies and create a proper solution
-- PostgreSQL RLS doesn't support column-level restrictions, so we need a different approach

-- Drop the conflicting policies
DROP POLICY IF EXISTS "Limited public access for signup validation" ON public.gyms;
DROP POLICY IF EXISTS "Deny public access to sensitive gym data" ON public.gyms;
DROP POLICY IF EXISTS "Authenticated users can view their gym data" ON public.gyms;
DROP POLICY IF EXISTS "Allow gym creation during admin signup" ON public.gyms;

-- Create a view for public signup access that only exposes safe columns
CREATE OR REPLACE VIEW public.gym_signup_info AS
SELECT 
    id,
    name,
    signup_code,
    parent_signup_code
FROM public.gyms;

-- Enable RLS on the view
ALTER VIEW public.gym_signup_info SET (security_barrier = true);

-- Create a policy that allows public access to the safe view only
-- But we can't actually create RLS policies on views in PostgreSQL
-- So instead, we'll create a security definer function for safe public access

-- Create a secure function for public gym lookup by signup codes
CREATE OR REPLACE FUNCTION public.get_gym_by_signup_code(code_param text)
RETURNS TABLE(id uuid, name text, signup_code text, parent_signup_code text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT g.id, g.name, g.signup_code, g.parent_signup_code
  FROM gyms g
  WHERE g.signup_code = code_param OR g.parent_signup_code = code_param;
$$;

-- Create a secure function for public gym lookup by parent signup code specifically
CREATE OR REPLACE FUNCTION public.get_gym_by_parent_code(parent_code_param text)
RETURNS TABLE(id uuid, name text, code text)
LANGUAGE sql
STABLE  
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT g.id, g.name, g.code
  FROM gyms g
  WHERE g.parent_signup_code = parent_code_param;
$$;

-- Grant execute permissions to the public for these safe functions
GRANT EXECUTE ON FUNCTION public.get_gym_by_signup_code TO public, anon;
GRANT EXECUTE ON FUNCTION public.get_gym_by_parent_code TO public, anon;

-- Remove the problematic public read policy completely
-- Now public users can only access gym data through the secure functions above