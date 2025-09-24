-- Fix RLS so staff/admin can update enrollments (e.g., apply discounts)
-- We drop restrictive ALL policies that conflict and recreate a permissive policy
BEGIN;

-- Drop conflicting restrictive ALL policies on enrollments
DROP POLICY IF EXISTS "Admins can manage enrollments" ON public.enrollments;
DROP POLICY IF EXISTS "Admins can manage enrollments for their gym" ON public.enrollments;
DROP POLICY IF EXISTS "Staff can manage enrollments" ON public.enrollments;

-- Create a single permissive policy allowing admin or staff of same gym to manage enrollments
CREATE POLICY "Admin or staff can manage enrollments"
ON public.enrollments
FOR ALL
USING (
  ((auth.jwt() ->> 'role') IN ('admin','staff'))
  AND ((auth.jwt() ->> 'gym_id')::uuid = gym_id)
)
WITH CHECK (
  ((auth.jwt() ->> 'role') IN ('admin','staff'))
  AND ((auth.jwt() ->> 'gym_id')::uuid = gym_id)
);

COMMIT;