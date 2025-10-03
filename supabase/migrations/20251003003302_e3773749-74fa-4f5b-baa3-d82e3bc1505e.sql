-- Add DELETE policy for payments table to allow gym admins to delete payments
CREATE POLICY "Admins can delete payments for their gym"
ON public.payments
FOR DELETE
USING (
  gym_id IN (
    SELECT gym_id 
    FROM public.users 
    WHERE id = auth.uid() 
    AND role = 'admin'::user_role
  )
);