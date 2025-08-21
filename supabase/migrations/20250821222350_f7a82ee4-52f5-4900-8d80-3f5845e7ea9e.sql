-- First, let's create a proper user roles system to avoid RLS recursion issues
-- and implement more granular security for financial data

-- Create a security definer function to check user roles safely
CREATE OR REPLACE FUNCTION public.get_user_role_safe(user_id uuid)
RETURNS text
LANGUAGE sql
STABLE 
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT role::text FROM public.users WHERE id = user_id;
$$;

-- Create a function to check if user is admin safely
CREATE OR REPLACE FUNCTION public.is_user_admin(user_id uuid)
RETURNS boolean  
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT (role = 'admin') FROM public.users WHERE id = user_id;
$$;

-- Create a function to check if user is staff safely
CREATE OR REPLACE FUNCTION public.is_user_staff_or_admin(user_id uuid)
RETURNS boolean
LANGUAGE sql  
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT (role IN ('admin', 'staff')) FROM public.users WHERE id = user_id;
$$;

-- Drop the overly permissive policies on transactions
DROP POLICY IF EXISTS "Users can manage transactions for their gym" ON public.transactions;
DROP POLICY IF EXISTS "Parents can view transactions for their students" ON public.transactions;

-- Create more secure, role-based policies for transactions table

-- Only admins can manage (insert/update/delete) financial transactions
CREATE POLICY "Only admins can manage transactions"
ON public.transactions
FOR ALL
TO authenticated
USING (
  is_user_admin(auth.uid()) AND 
  gym_id = get_current_user_gym_id()
)
WITH CHECK (
  is_user_admin(auth.uid()) AND
  gym_id = get_current_user_gym_id()  
);

-- Admins and staff can view all transactions in their gym  
CREATE POLICY "Admins and staff can view gym transactions"
ON public.transactions
FOR SELECT
TO authenticated
USING (
  is_user_staff_or_admin(auth.uid()) AND
  gym_id = get_current_user_gym_id()
);

-- Parents can only view transactions for their own students
CREATE POLICY "Parents can view their students transactions"
ON public.transactions
FOR SELECT
TO authenticated  
USING (
  get_user_role_safe(auth.uid()) = 'parent' AND
  gym_id = get_current_user_gym_id() AND
  student_id IN (
    SELECT id FROM students 
    WHERE parent_id = auth.uid()
  )
);

-- Ensure no public access to transactions - all access must be authenticated
-- This policy denies access to anyone not authenticated
CREATE POLICY "Deny public access to transactions"
ON public.transactions
FOR ALL
TO anon, public
USING (false)
WITH CHECK (false);